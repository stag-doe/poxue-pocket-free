'use strict';
/* 独立于聊天软件：本地照片识别、确认导入、可维护的情境补给。 */
(() => {
 const $ = id => document.getElementById(id);
 const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now()+'-'+Math.random().toString(36).slice(2);
 const read = (key,fallback) => { try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{return fallback;} };
 const write = (key,value) => localStorage.setItem(key,JSON.stringify(value));
 const DRAFT = 'summit-demo-photo-draft-v1';
 let draft=read(DRAFT,{text:'',date:'',rows:[]}), rows=Array.isArray(draft.rows)?draft.rows:[];
 let image=null, imageURL='', rotation=0, worker=null, job=0, busy=false, enginePromise=null, progress=0;
 let workerURL='', coreURL='';
 const result = (text,error=false) => { $('impResult').textContent=text;$('impResult').classList.toggle('px-error',error); };
 function saveDraft(){try{draft={text:$('impText').value,date:$('impDate').value,rows};write(DRAFT,draft);}catch{result('草稿未能保存，请先复制文字；浏览器存储可能已满。',true);}}
 function openImport(){
  $('impDate').value=todayStr();
  if(draft.date && draft.date!==todayStr() && (draft.text||rows.length)) result('这是旧草稿，尚未导入；日期已切到今天，请核对内容。');
  $('impOverlay').classList.add('show');$('impText').focus();
 }
 $('impText').value=typeof draft.text==='string'?draft.text:'';
 $('impDate').value=draft.date||todayStr();
 $('importToggle').onclick=openImport;
 $('photoImportToggle').onclick=()=>{openImport();$('impPick').focus();$('impFile').click();};
 $('impCancel').onclick=()=>{saveDraft();$('impOverlay').classList.remove('show');};
 $('impOverlay').addEventListener('click',e=>{if(e.target===$('impOverlay'))$('impCancel').click();});
 $('impText').oninput=()=>{rows=[];$('impReview').hidden=true;saveDraft();};
 $('impDate').onchange=saveDraft;
 $('impClear').onclick=()=>{if(($('impText').value||rows.length)&&!confirm('清空当前照片草稿？已经导入的任务不受影响。'))return;cancelOCR();rows=[];draft={};$('impText').value='';$('impDate').value=todayStr();$('impReview').hidden=true;clearImage();saveDraft();result('草稿已清空。');};
 function clearImage(){if(imageURL)URL.revokeObjectURL(imageURL);imageURL='';image=null;rotation=0;$('impImage').hidden=true;$('impImage').removeAttribute('src');$('impRotate').disabled=true;$('impRecognize').disabled=true;}
 function setBusy(value){busy=value;$('impPick').disabled=value;$('impRotate').disabled=value||!image;$('impRecognize').disabled=value||!image;$('impStop').hidden=!value;$('impProgress').hidden=!value;}
 async function choosePhoto(file){
  if(busy){result('正在识别，先取消再更换照片。',true);return;}
  if(!file||!/^image\/(jpeg|png|webp|bmp)$/.test(file.type)){result('请选择 JPG、PNG、WebP 或 BMP 图片。',true);return;}
  if(file.size>20*1024*1024){result('图片超过20MB，请先缩小后再选择。',true);return;}
  const token=++job;clearImage();imageURL=URL.createObjectURL(file);const candidate=new Image();
  try{candidate.src=imageURL;await candidate.decode();if(token!==job)return;if(candidate.naturalWidth*candidate.naturalHeight>40e6)throw Error('too large');image=candidate;$('impImage').src=imageURL;$('impImage').hidden=false;setBusy(false);$('impOcrStat').textContent='照片已就绪。文字横向、清晰时识别更可靠；可以旋转后再识别。';result('');}catch{clearImage();result('无法读取图片，或尺寸过大。请改用清晰、较小的 JPG/PNG。',true);}
 }
 $('impPick').onclick=()=>$('impFile').click();
 $('impFile').onchange=e=>{choosePhoto(e.target.files[0]);e.target.value='';};
 $('impOverlay').addEventListener('paste',e=>{const item=[...(e.clipboardData?.items||[])].find(x=>x.type.startsWith('image/'));if(item){e.preventDefault();choosePhoto(item.getAsFile());}});
 $('impDrop').addEventListener('dragover',e=>{e.preventDefault();$('impDrop').classList.add('dragover');});
 $('impDrop').addEventListener('dragleave',()=>$('impDrop').classList.remove('dragover'));
 $('impDrop').addEventListener('drop',e=>{e.preventDefault();$('impDrop').classList.remove('dragover');choosePhoto(e.dataTransfer.files[0]);});
 $('impRotate').onclick=()=>{rotation=(rotation+90)%360;$('impImage').style.transform='';$('impOcrStat').textContent='识别时将旋转 '+rotation+'°。';};
 function photoCanvas(){
  const sw=image.naturalWidth,sh=image.naturalHeight,scale=Math.min(2,2200/Math.max(sw,sh));
  const w=Math.round(sw*scale),h=Math.round(sh*scale),canvas=document.createElement('canvas');
  canvas.width=rotation%180?h:w;canvas.height=rotation%180?w:h;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(rotation*Math.PI/180);ctx.drawImage(image,-w/2,-h/2,w,h);return canvas;
 }
 let controller;
 function cancelOCR(){job++;controller?.abort();setBusy(false);$('impOcrStat').textContent='已取消识别。';}
 $('impStop').onclick=cancelOCR;
 $('impRecognize').onclick=async()=>{
  if(!image||busy)return;
  const token=++job;controller=new AbortController();const signal=controller.signal;
  setBusy(true);$('impProgress').removeAttribute('value');
  const report=t=>{if(job===token)$('impOcrStat').textContent=t};
  const timeout=setTimeout(()=>{if(job===token)controller.abort()},120000);
  try{
   report('正在加载本机识字模型…');
   const blob=await new Promise(resolve=>photoCanvas().toBlob(resolve,'image/png'));
   const {recognizePhoto}=await import('./reader.js');
   const txt=await recognizePhoto(new File([blob],'capture.png',{type:'image/png'}),report,signal);
   if(token!==job)return;
   $('impText').value+=($('impText').value?'\n':'')+txt;rows=[];$('impReview').hidden=true;saveDraft();
   report('识别完成，请对照图片核对草稿。');result('点击“整理成任务预览”，核对后再确认导入。');
  }catch(e){report('未能识别，请重试或直接粘贴文字。')}
  finally{clearTimeout(timeout);if(job===token)setBusy(false)}
 };
 function cleanText(s){return s.replace(/([\u4e00-\u9fff]) +(?=[\u4e00-\u9fff])/g,'$1').trim();}
 function parseTasks(text){
  let category='',period='',current=null;const out=[];
  const aliases=new Map();
  EXAMS.forEach(c=>{aliases.set(c.name,c.name);if(c.short)aliases.set(c.short,c.name);});
  ['阅读','实践','复盘'].forEach(c=>{if(!aliases.has(c))aliases.set(c,c);});
  function infer(s){
   const rules=[[/阅读|读书/,'阅读'],[/测试|练习/,'实践'],[/回顾|总结/,'复盘']];
   return rules.find(([re])=>re.test(s))?.[1]||'待分类';
  }
  const lines=text.replace(/[；。]/g,'\n').replace(/[，,]\s*(?=(?:然后|接着|到了晚上|今天下午|下午还要))/g,'\n').split(/\r?\n/);
  for(const raw of lines){
   const indent=/^\s+\S/.test(raw);let line=cleanText(raw.replace(/^\s*[-*•·☐□✓✔]\s*/,'')).replace(/^\d+(?:[)、]\s*|\.(?!\d)\s*)/,'');
   if(!line||/^\d{4}[-年]\d{1,2}[-月]\d{1,2}日?$/.test(line))continue;
   line=line.replace(/^(?:然后|接着)(?:就是|是|再)?\s*/,'');
   const timing=line.match(/^(?:今天|到了)?(上午|早上|早晨|中午|下午|晚上|傍晚)(?:的任务是|的任务|还要|要|先)?[：:\s]*/);
   if(timing){period=timing[1];line=line.slice(timing[0].length);current=null;category='';if(!line)continue;}
   if(indent&&current&&!timing){current.subs.push(line);continue;}
   if(/^[^:：]{1,30}[:：]$/.test(line)||/^【.{1,30}】$/.test(line)||aliases.has(line)){
    const heading=line.replace(/^【|】$|[:：]$/g,'');category=aliases.get(heading)||heading;current=null;continue;
   }
   let lineTag='';const tag=line.match(/^(主线|副线)[:：]\s*/);
   if(tag){lineTag=tag[1]==='主线'?'main':'side';line=line.slice(tag[0].length);}
   let ownCategory='';const label=line.match(/^([^:：]{1,30})[:：]\s*/);
   if(label&&aliases.has(label[1])){ownCategory=aliases.get(label[1]);line=line.slice(label[0].length);}
   let title=line,subs=[];const nested=line.match(/^(.+?)(?:[，,]?\s*(?:包括|包含)|[：:](?!\d{2}(?:\D|$)))(.+)$/);
   if(nested){title=nested[1].trim();subs=nested[2].split(/[、，,／/]|以及/).map(s=>s.trim()).filter(Boolean);}
   if(!title)continue;
   current={category:ownCategory||category||infer(line),text:(period?period+' · ':'')+title,subs,line:lineTag,include:true};out.push(current);
  }
  return out;
 }
 function textInput(value,label,change){const e=document.createElement('input');e.value=value;e.setAttribute('aria-label',label);e.oninput=()=>{change(e.value);saveDraft();};return e;}
 function preview(){
  const list=$('impPreview');list.replaceChildren();$('impReview').hidden=!rows.length;
  rows.forEach((r,i)=>{const wrap=document.createElement('div');wrap.className='px-task';const grid=document.createElement('div');grid.className='px-task-grid';
   grid.append(textInput(r.category,'分类 '+(i+1),v=>r.category=v),textInput(r.text,'任务名 '+(i+1),v=>r.text=v));
   const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=r.include!==false;check.onchange=()=>{r.include=check.checked;saveDraft();};label.append(check,' 导入这项');grid.append(label);wrap.append(grid);
   const subs=document.createElement('textarea');subs.rows=2;subs.value=r.subs.join('\n');subs.placeholder='小点：每行一个；没有则留空';subs.setAttribute('aria-label','小点 '+(i+1));subs.oninput=()=>{r.subs=subs.value.split('\n').map(s=>s.trim()).filter(Boolean);saveDraft();};wrap.append(subs);list.append(wrap);
  });
 }
 $('impParse').onclick=()=>{if($('impText').value.length>50000){result('文字过长，请按天分批导入。',true);return;}const parsed=parseTasks($('impText').value);if(parsed.length>200){result('超过200项，请把文字分成几批导入。没有截断或丢弃原文。',true);return;}rows=parsed;preview();saveDraft();result(rows.length?'整理出 '+rows.length+' 项，请核对分类和小点。':'没有可用的任务文字。',!rows.length);};
 $('impAddPreview').onclick=()=>{rows.push({category:EXAMS[0]?.name||'日常',text:'',subs:[],include:true});preview();saveDraft();};
 $('impGo').onclick=()=>{
  const date=$('impDate').value;const dt=new Date(date+'T12:00');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||isNaN(dt)||dt.getFullYear()!==+date.slice(0,4)||dt.getMonth()+1!==+date.slice(5,7)||dt.getDate()!==+date.slice(8)){result('请选有效的任务日期。',true);return;}
  const selected=rows.filter(r=>r.include!==false);if(!selected.length||selected.some(r=>!r.category.trim()||!r.text.trim())){result('请保留至少一项，并填写分类和任务名。',true);return;}
  const fingerprint=r=>JSON.stringify([r.category.trim(),r.text.trim(),r.subs.map(s=>s.trim())]);
  const seen=new Set(tasksOf(date).map(({t})=>fingerprint({category:EXAMS.find(c=>c.id===t.course)?.name||'',text:t.text,subs:t.subs||[]})));
  const fresh=[];let skipped=0;for(const r of selected){const fp=fingerprint(r);if(seen.has(fp)){skipped++;continue;}seen.add(fp);fresh.push(r);}
  if(!fresh.length){result('这些任务已经存在，没有重复添加。');return;}
  const snapshot={plan:JSON.parse(JSON.stringify(userPlan)),courses:EXAMS.slice(),dates:WEEK_DATES.slice()};
  const diskKeys=[...new Set([...Object.values(K),P+'config'])];const disk=new Map(diskKeys.map(k=>[k,localStorage.getItem(k)]));
  try{
   userPlan[date]=userPlan[date]||[];
   for(const r of fresh){let c=EXAMS.find(c=>c.name===r.category.trim()||c.short===r.category.trim());if(!c){c={id:'photo-'+uid(),name:r.category.trim(),short:r.category.trim().slice(0,6),color:CPAL[EXAMS.length%CPAL.length]};EXAMS.push(c);}const t={course:c.id,text:r.text.trim()};if(r.subs.length)t.subs=r.subs.slice();if($('impParts').checked)t.parts=3;if(r.line){t.line=r.line;if(r.line==='main')t.w=2;}userPlan[date].push(t);}
   if(!WEEK_DATES.includes(date))WEEK_DATES.push(date);WEEK_DATES.sort();CFG.dates=WEEK_DATES;CFG.courses=EXAMS;
   write(P+'config',CFG);saveAll();
  }catch{
   userPlan=snapshot.plan;EXAMS.splice(0,EXAMS.length,...snapshot.courses);WEEK_DATES.splice(0,WEEK_DATES.length,...snapshot.dates);
   try{for(const [k,v] of disk){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}}catch{}
   result('未能保存任务，草稿仍在。请先备份浏览器数据，检查可用存储空间后重试。',true);return;
  }
  $('atCourse').replaceChildren(...EXAMS.map(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.short;return o;}));
  rows=[];$('impReview').hidden=true;$('impText').value='';draft={};saveDraft();render();result('已导入 '+fresh.length+' 项到 '+date+(skipped?'；跳过 '+skipped+' 项重复任务':'')+'。'+(date!==todayStr()?'可到地图查看该日期。':''));
 };
 if(rows.length)preview();
 window.PhotoTasks={parse:parseTasks,open:openImport};

 /* The legacy web fox is retired. Keep stored cards for a future redesign.
    A no-op adapter prevents older task/focus hooks from reopening its dialogue. */
 ['careBtn','careOverlay','careToast'].forEach(id=>$(id)?.remove());
 window.PoxueSupport={
  offer(){}, autoEnabled:()=>false, offerReward(){}, tick(){}, open(){}, isResting:()=>false
 };
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('impOverlay').classList.contains('show'))$('impCancel').click();
 });
})();
