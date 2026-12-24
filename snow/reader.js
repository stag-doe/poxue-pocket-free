export async function recognizePhoto(file, progress, signal){
  // The large engine loads only on the first explicit recognition request.
  const {PaddleOCR} = await import(/* @vite-ignore */ new URL("../engine/sdk.mjs",document.baseURI).href);
  const absolute = (p)=>new URL("../engine/"+p,document.baseURI).href;
  const stop = () => engine?.dispose();
  let engine;
  signal.throwIfAborted();
  signal.addEventListener("abort",stop,{once:true});
  try {
    progress("正在加载中文识字模型，首次使用建议连接 Wi-Fi…");
    engine = await PaddleOCR.create({lang:"ch",ocrVersion:"PP-OCRv5",worker:true,
      textDetectionModelName:"PP-OCRv5_mobile_det",textDetectionModelAsset:{url:absolute("det.tar")},
      textRecognitionModelName:"PP-OCRv5_mobile_rec",textRecognitionModelAsset:{url:absolute("rec.tar")},
      ortOptions:{backend:"wasm",numThreads:1,wasmPaths:absolute("ort/")}});
    signal.throwIfAborted();
    progress("正在本机识字…");
    const [page]=await engine.predict(file);
    signal.throwIfAborted();
    const text=page.items.map((x)=>(x.score<0.72?"〔待核对〕":"")+x.text).join("\n");
    if(!text.trim()) throw Error("这张图没读出文字，可以裁小范围再试。");
    return text;
  } finally {signal.removeEventListener("abort",stop);stop();}
}
