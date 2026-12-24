/* Scene-only enhancement. Existing task, timer, reward and save functions own all data. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  if(!$('shFocus')||$('journeyScene'))return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const node=(tag,cls,html)=>{const n=document.createElement(tag);n.className=cls;if(html)n.innerHTML=html;return n;};
  const card=$('shFocus');
  card.classList.add('ritual-card');
  card.querySelector('.duo-title').textContent='静修堂';
  const scene=node('div','ritual-scene',`<div class="ritual-light"></div><div class="ritual-object" aria-hidden="true"><canvas width="400" height="330"></canvas><div class="incense-stick"><i class="incense-ember"></i><i class="incense-ash"></i></div><div class="incense-bowl"><i></i></div></div><span class="ritual-caption">一炷香，只做眼前这一件事</span>`);
  scene.id='ritualScene';
  $('incTime').before(scene);
  const roomButton=node('button','ritual-enter','进入静修');roomButton.type='button';roomButton.id='enterRitual';
  card.querySelector('.duo-title').after(roomButton);
  const stateLine=node('p','ritual-state','尚未点香。坐定了再开始。');stateLine.id='ritualState';$('incBtns').after(stateLine);
  const room=node('dialog','ritual-room');room.id='ritualRoom';room.setAttribute('aria-label','静修堂专注场景');
  const close=node('button','ritual-close','返回任务 · 计时继续');close.type='button';room.append(close);document.body.append(room);
  let placeholder=null;
  roomButton.onclick=()=>{
    placeholder=document.createComment('focus-card-home');card.before(placeholder);room.append(card);room.showModal();close.focus();
  };
  close.onclick=()=>room.close();
  room.addEventListener('close',()=>{if(placeholder){placeholder.replaceWith(card);placeholder=null;}roomButton.focus();});

  const journey=node('section','journey-scene',`<img class="journey-art" src="trail.png" alt="晨光中的松林与岩壁，石阶曲折攀向山顶凉亭"><div class="journey-heading"><span>破雪登峰</span><h2>走在山路上</h2><p>每完成一点，便往前走一点。</p></div><svg class="journey-world" viewBox="0 0 1536 1024" aria-hidden="true"><defs><linearGradient id="walkerCoat"><stop stop-color="#e9af64"/><stop offset="1" stop-color="#a4532e"/></linearGradient></defs><path id="journeyPath" d="M170 909 Q230 847 303 785 Q325 718 419 681 Q500 644 586 633 Q661 612 673 576 Q650 555 716 544 Q800 522 864 510 Q923 485 884 466 Q846 443 806 424 Q773 409 798 391 Q853 369 892 366 Q951 341 974 315 Q1018 292 1086 281 Q1116 269 1081 252 Q1043 235 1059 218 Q1113 187 1138 166 Q1150 133 1200 121" fill="none" stroke="none"/><g id="journeyWalker"><ellipse cx="0" cy="1" rx="16" ry="5" fill="#15221a66"/><g class="walker-body"><path class="walker-leg a" d="M-4 -22 L-7 -10 -13 0"/><path class="walker-leg b" d="M3 -22 L7 -10 12 0"/><path d="M-9 -45 Q0 -52 10 -44 L9 -21 -8 -21Z" fill="url(#walkerCoat)" stroke="#633b25" stroke-width="2"/><rect x="-12" y="-42" width="14" height="20" rx="5" fill="#476153" stroke="#273c30" stroke-width="2"/><path class="walker-arm a" d="M8 -42 L16 -32 23 -38"/><path class="walker-arm b" d="M-6 -43 L-18 -31 -16 -21"/><path d="M24 -39 L24 0" stroke="#84674a" stroke-width="3"/><circle cx="2" cy="-55" r="8" fill="#d8ae82"/><path d="M-8 -59 Q0 -72 11 -59 L16 -56 -12 -56Z" fill="#4b5744"/></g></g></svg><div class="journey-hud"><p id="journeyPlace"></p><strong id="journeyPercent"></strong><p id="journeyNext"></p><button type="button" id="journeyGo">去做下一步</button></div>`);
  journey.id='journeyScene';$('shProgress').before(journey);
  // The world is a camera viewport, not a landscape card with a headline.
  document.body.prepend(journey);
  journey.querySelector('.journey-heading').remove();
  const view=node('div','journey-viewport'),plane=node('div','journey-plane');
  view.id='journeyViewport';view.tabIndex=0;view.setAttribute('aria-label','山路视角：拖动移动，滚轮或双指缩放；方向键移动，加减号缩放');
  plane.append(journey.querySelector('.journey-art'),journey.querySelector('.journey-world'));view.append(plane);journey.prepend(view);
  view.append(node('div','journey-clouds'),node('div','journey-clouds far'));
  const controls=node('nav','journey-controls',`<button type="button" id="cameraMinus" aria-label="缩小山景">−</button><output id="cameraScale" aria-live="off">100%</output><button type="button" id="cameraPlus" aria-label="放大山景">＋</button><button type="button" id="cameraFollow" aria-pressed="true">跟随角色</button><button type="button" id="cameraReset">全景</button><button type="button" id="cameraExpand">展开场景</button>`);
  controls.setAttribute('aria-label','山景镜头控制');journey.append(controls);
  const compass=node('div','journey-compass');compass.append($('journeyPlace'),$('journeyPercent'));journey.append(compass);
  const hint=node('div','journey-hint','拖动看山路 · 滚轮 / 双指缩放');journey.append(hint);
  const taskToggle=node('button','journey-task-toggle','眼前任务');taskToggle.type='button';taskToggle.id='cameraTasks';taskToggle.setAttribute('aria-expanded','false');journey.append(taskToggle);
  const hud=journey.querySelector('.journey-hud');hud.hidden=true;
  taskToggle.onclick=()=>{hud.hidden=!hud.hidden;taskToggle.setAttribute('aria-expanded',String(!hud.hidden));};
  const worldRoom=node('dialog','journey-room');worldRoom.id='journeyRoom';worldRoom.setAttribute('aria-label','沉浸登山场景');document.body.append(worldRoom);
  let journeyHome=null,previousOverflow='';
  $('cameraExpand').onclick=()=>{
    if(worldRoom.open){worldRoom.close();return;}
    journeyHome=document.createComment('journey-home');journey.before(journeyHome);worldRoom.append(journey);previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';worldRoom.showModal();$('cameraExpand').textContent='收起场景';view.focus();cameraLayout();
  };
  worldRoom.addEventListener('close',()=>{if(journeyHome){journeyHome.replaceWith(journey);journeyHome=null;}document.body.style.overflow=previousOverflow;$('cameraExpand').textContent='展开场景';cameraLayout();$('cameraExpand').focus();});
  $('journeyGo').onclick=()=>{
    const go=()=>{$('shTasks').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});const next=$('taskList').querySelector('.quest:not(.qdone) .name');if(next){next.tabIndex=-1;next.focus({preventScroll:true});}};
    if(worldRoom.open){worldRoom.addEventListener('close',go,{once:true});worldRoom.close();}else go();
  };
  const path=$('journeyPath'),walker=$('journeyWalker'),length=path.getTotalLength();
  journey.querySelector('.journey-art').src='trail.png';
  journey.querySelector('.journey-art').alt='清晨雪山，积雪松林与银白石阶沿山脊通往峰顶凉亭';
  // Four photographic poses in a transparent 2x2 sheet; no stick-figure overlay.
  walker.querySelector('.walker-body').remove();
  const ns='http://www.w3.org/2000/svg';
  const human=document.createElementNS(ns,'svg');human.id='journeyHuman';human.setAttribute('x','-62');human.setAttribute('y','-99');human.setAttribute('width','108');human.setAttribute('height','108');human.setAttribute('viewBox','0 0 640 640');human.setAttribute('overflow','hidden');
  const clip=document.createElementNS(ns,'clipPath');clip.id='journeyFrameClip';clip.setAttribute('clipPathUnits','userSpaceOnUse');const clipRect=document.createElementNS(ns,'rect');clipRect.setAttribute('width','640');clipRect.setAttribute('height','640');clip.append(clipRect);human.append(clip);
  const frameGroup=document.createElementNS(ns,'g');frameGroup.setAttribute('clip-path','url(#journeyFrameClip)');human.append(frameGroup);
  const sprite=document.createElementNS(ns,'image');sprite.setAttribute('href','climb.png');sprite.setAttribute('width','1280');sprite.setAttribute('height','1280');frameGroup.append(sprite);const facing=document.createElementNS(ns,'g');facing.append(human);walker.append(facing);
  const spriteProbe=new Image();spriteProbe.onload=()=>{const w=spriteProbe.naturalWidth,h=spriteProbe.naturalHeight;human.setAttribute('viewBox',`0 0 ${w/2} ${h/2}`);clipRect.setAttribute('width',w/2);clipRect.setAttribute('height',h/2);sprite.setAttribute('width',w);sprite.setAttribute('height',h);};spriteProbe.src='climb.png';
  function stride(n){const w=Number(sprite.getAttribute('width'))/2,h=Number(sprite.getAttribute('height'))/2;sprite.setAttribute('x',-(n%2)*w);sprite.setAttribute('y',-Math.floor(n/2)*h);human.dataset.frame=String(n);}
  stride(0);
  const campLayer=document.createElementNS(ns,'g');campLayer.id='journeyCamps';path.after(campLayer);
  [0,.25,.5,.75,1].forEach((p,i)=>{
    const at=path.getPointAtLength(p*length),g=document.createElementNS(ns,'g');
    g.setAttribute('transform',`translate(${at.x} ${at.y})`);g.setAttribute('class','journey-camp');
    g.innerHTML='<path d="M15 4V-27M15-27L38-22 15-16"/><circle cx="15" cy="4" r="4"/><title></title>';
    g.setAttribute('role','button');g.addEventListener('click',()=>visitCamp(i));
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();visitCamp(i);}});
    campLayer.append(g);
  });
  const openedPath=path.cloneNode();openedPath.removeAttribute('id');openedPath.setAttribute('class','realm-path-open');openedPath.setAttribute('pathLength','1');path.after(openedPath);
  const stageNote=node('p','journey-stage-note');stageNote.id='journeyStageNote';compass.append(stageNote);
  const chapters=node('details','journey-chapters','<summary>本期关卡</summary><div id="journeyChapters"></div>');hud.append(chapters);
  let displayed=null,target=null,walkingFrame=0,currentDate='';
  const camera={zoom:1.35,x:768,y:512,follow:true,width:1,height:1,base:1};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function drawCamera(){
    const s=camera.base*camera.zoom,halfW=camera.width/(2*s),halfH=camera.height/(2*s);
    camera.x=clamp(camera.x,halfW,1536-halfW);camera.y=clamp(camera.y,halfH,1024-halfH);
    plane.style.transform=`translate(${camera.width/2-camera.x*s}px,${camera.height/2-camera.y*s}px) scale(${s})`;
    view.dataset.zoom=camera.zoom.toFixed(3);view.dataset.cameraX=camera.x.toFixed(2);view.dataset.cameraY=camera.y.toFixed(2);
    $('cameraScale').textContent=Math.round(camera.zoom*100)+'%';$('cameraMinus').disabled=camera.zoom<=1;$('cameraPlus').disabled=camera.zoom>=4;
    $('cameraFollow').setAttribute('aria-pressed',String(camera.follow));
    const entrance=$('pavilionEntrance');if(entrance){entrance.style.left=clamp(camera.width/2+(1200-camera.x)*s,90,camera.width-90)+'px';entrance.style.top=clamp(camera.height/2+(150-camera.y)*s,120,camera.height-180)+'px';}
  }
  function followCamera(at){
    if(!camera.follow)return;
    camera.x=at.x+camera.width*.1/(camera.base*camera.zoom);camera.y=at.y-camera.height*.18/(camera.base*camera.zoom);drawCamera();
  }
  function cameraLayout(){
    const rect=view.getBoundingClientRect();if(!rect.width||!rect.height)return;
    camera.width=rect.width;camera.height=rect.height;camera.base=Math.max(rect.width/1536,rect.height/1024);
    if(camera.follow&&displayed!==null)followCamera(path.getPointAtLength(displayed*length));else drawCamera();
  }
  function zoomCamera(next,x=camera.width/2,y=camera.height/2){
    const before=camera.base*camera.zoom,wx=camera.x+(x-camera.width/2)/before,wy=camera.y+(y-camera.height/2)/before;
    camera.zoom=clamp(next,1,4);const after=camera.base*camera.zoom;camera.x=wx-(x-camera.width/2)/after;camera.y=wy-(y-camera.height/2)/after;
    camera.follow=false;drawCamera();
  }
  function pan(dx,dy){camera.follow=false;camera.x-=dx/(camera.base*camera.zoom);camera.y-=dy/(camera.base*camera.zoom);drawCamera();}
  $('cameraPlus').onclick=()=>zoomCamera(camera.zoom*1.25);$('cameraMinus').onclick=()=>zoomCamera(camera.zoom/1.25);
  $('cameraReset').onclick=()=>{camera.follow=false;camera.zoom=1;camera.x=768;camera.y=512;drawCamera();};
  $('cameraFollow').onclick=()=>{camera.follow=!camera.follow;if(camera.follow){camera.zoom=Math.max(1.6,camera.zoom);followCamera(path.getPointAtLength((displayed||0)*length));}drawCamera();};
  view.addEventListener('wheel',e=>{e.preventDefault();const rect=view.getBoundingClientRect();zoomCamera(camera.zoom*Math.exp(-clamp(e.deltaY,-200,200)*.0025),e.clientX-rect.left,e.clientY-rect.top);},{passive:false});
  const pointers=new Map();
  view.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;view.focus({preventScroll:true});view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});view.classList.add('dragging');});
  view.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const before=[...pointers.values()],old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){pan(e.clientX-old.x,e.clientY-old.y);return;}
    const after=[...pointers.values()],distance=a=>Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),center=a=>({x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2});
    const a=center(before),b=center(after),rect=view.getBoundingClientRect();if(distance(before)>1)zoomCamera(camera.zoom*distance(after)/distance(before),a.x-rect.left,a.y-rect.top);pan(b.x-a.x,b.y-a.y);
  });
  const release=e=>{pointers.delete(e.pointerId);if(!pointers.size)view.classList.remove('dragging');};
  view.addEventListener('pointerup',release);view.addEventListener('pointercancel',release);view.addEventListener('lostpointercapture',release);
  view.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0','f'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')pan(60,0);if(e.key==='ArrowRight')pan(-60,0);if(e.key==='ArrowUp')pan(0,60);if(e.key==='ArrowDown')pan(0,-60);if(e.key==='+'||e.key==='=')$('cameraPlus').click();if(e.key==='-')$('cameraMinus').click();if(e.key==='0')$('cameraReset').click();if(e.key==='f')$('cameraFollow').click();}});
  new ResizeObserver(cameraLayout).observe(view);cameraLayout();
  function place(p){const at=path.getPointAtLength(Math.max(0,Math.min(1,p))*length),ahead=path.getPointAtLength(Math.min(length,p*length+8));walker.setAttribute('transform',`translate(${at.x} ${at.y}) scale(${1.22-p*.46})`);facing.setAttribute('transform',ahead.x<at.x-.3?'scale(-1 1)':'scale(1 1)');displayed=p;followCamera(at);}
  function climb(next,initial){
    cancelAnimationFrame(walkingFrame);
    journey.classList.remove('walking');stride(0);
    if(initial||reduced.matches||document.hidden){place(next);return;}
    const from=displayed??next,start=performance.now(),duration=Math.min(5500,Math.max(1500,Math.abs(next-from)*18000));
    journey.classList.add('walking');
    function frame(now){const f=Math.min(1,(now-start)/duration);place(from+(next-from)*(f*f*(3-2*f)));stride(Math.floor((now-start)/180)%4);if(f<1)walkingFrame=requestAnimationFrame(frame);else{journey.classList.remove('walking');stride(0);}}
    walkingFrame=requestAnimationFrame(frame);
  }
  function updateJourney(){
    const day=todayStr(),todayView=location.hash==='#today',all=todayView?dayUnits(day):WEEK_DATES.flatMap(d=>dayUnits(d));
    const realm=window.PoxueRealm?.view(),taskProgress=Math.max(0,Math.min(1,progressOf(all)||0));
    const p=realm?realm.position:taskProgress;
    if(p!==target){climb(p,target===null);target=p;}currentDate=day;
    const names=window.PoxueRealmCore?.names||['见微','洞明','通玄','化境','自在'];
    const regions=window.PoxueRealmCore?.regions||['雪麓','霜林','云脊','天台','峰顶'];
    const reached=realm?realm.stage:Math.min(4,Math.floor(p*4));
    $('journeyPlace').textContent=regions[reached]+' · '+names[reached];
    $('journeyPercent').textContent=(todayView?'今日任务 ':'本期任务 ')+Math.round(taskProgress*100)+'%';
    journey.dataset.progress=String(p);
    journey.dataset.realmStage=String(reached);
    [...campLayer.children].forEach((g,i)=>{
      const unlocked=i<=reached;g.classList.toggle('reached',unlocked);g.classList.toggle('unlocked',unlocked);g.classList.toggle('locked',!unlocked);
      g.setAttribute('tabindex',unlocked?'0':'-1');g.setAttribute('aria-disabled',String(!unlocked));
      const title=regions[i]+' · '+names[i]+(unlocked?'，已解锁':'，破境后解锁');g.querySelector('title').textContent=title;g.setAttribute('aria-label',title);
    });
    openedPath.setAttribute('stroke-dasharray',`${Math.max(.001,p)} 1`);
    stageNote.textContent=realm?(realm.stage===4?'自在 · 五境已抵达':realm.phase==='圆满'?'修为圆满 · 完成约定成果后破境':'本境修为 '+Number(realm.remaining.toFixed(1))+' / '+realm.need):'';
    const groups=EXAMS.map(c=>{const us=all.filter(u=>u.t.course===c.id),total=us.reduce((s,u)=>s+u.w,0);return {name:c.name,total,progress:total?us.reduce((s,u)=>s+(u.done?u.w:0),0)/total:0};}).filter(g=>g.total>0);
    const signature=JSON.stringify(groups);if(chapters.dataset.signature!==signature){chapters.dataset.signature=signature;const nodes=groups.map(g=>{const row=node('div','journey-chapter');const label=node('span','');label.textContent=g.name+' · '+Math.round(g.progress*100)+'%';const bar=document.createElement('progress');bar.max=1;bar.value=g.progress;bar.setAttribute('aria-label',g.name+'关卡进度');row.append(label,bar);return row;});$('journeyChapters').replaceChildren(...nodes);}
    const pending=tasksOf(day).find(({key,t})=>!t.optional&&!taskDone(key,t));
    $('journeyNext').textContent=pending?'眼前一步：'+pending.t.text:tasksOf(day).length?'今天的必做已走完，可以歇一歇。':'还没有今日任务，先添一件就好。';
    journey.setAttribute('aria-label','雪山修行：'+names[reached]+'。'+(todayView?'今日':'本期')+'任务完成 '+Math.round(taskProgress*100)+'%');
  }
  let burning=false,burn=0,lastEnded=null;
  function updateIncense(){
    const active=focus.active;
    burning=!!active;
    if(active){
      const elapsed=Math.max(0,(Date.now()-active.start)/1000);
      burn=active.mode==='pomo'?Math.min(1,elapsed/POMO_SEC):(elapsed%POMO_SEC)/POMO_SEC;
      lastEnded=null;
      stateLine.textContent=active.mode==='pomo'?'香在慢慢燃。你只管眼前这一步。':'自由计时 · 每25分钟自动续一炷，时间连续累计。';
    }else{
      // Keep the finished incense visible until the user closes it.
      if(worldRoom.open&&pendingLevel)worldRoom.close();
      const recent=focus.sessions.at(-1);
      if(recent&&recent.start!==lastEnded){burn=recent.xiang>0?1:Math.min(1,recent.mins/25);lastEnded=recent.start;}
      stateLine.textContent=recent?'这一段已经留下了。休息一下，再决定是否继续。':'尚未点香。坐定了再开始。';
    }
    scene.classList.toggle('burning',burning);scene.classList.toggle('finished',!burning&&burn>=1);
    scene.style.setProperty('--remaining',String(Math.max(0,1-burn)));
    scene.setAttribute('aria-label',burning?'香已燃去 '+Math.round(burn*100)+'%':burn>=1?'香已燃尽':'香未燃烧');
  }
  const canvas=scene.querySelector('canvas'),ctx=canvas.getContext('2d');let smokeFrame=0,lastPaint=0;
  function smoke(now){
    smokeFrame=0;
    if(document.hidden||reduced.matches||!burning){ctx.clearRect(0,0,400,330);return;}
    if(now-lastPaint>40){
      lastPaint=now;ctx.clearRect(0,0,400,330);
      if(scene.getBoundingClientRect().bottom>0&&scene.getBoundingClientRect().top<innerHeight){
        const origin=248-160*(1-burn),time=now/1000;
        for(let w=0;w<5;w++){
          ctx.beginPath();ctx.moveTo(200,origin);
          for(let j=1;j<65;j++){const t=j/64,y=origin-t*170,x=200+Math.sin(t*9-time*.9+w*.6)*t*16+Math.sin(t*5+time*.4)*t*22;ctx.lineTo(x,y);}
          const fade=ctx.createLinearGradient(0,origin,0,origin-170);fade.addColorStop(0,'rgba(231,225,207,.16)');fade.addColorStop(.45,'rgba(234,228,209,.10)');fade.addColorStop(1,'rgba(239,231,211,0)');ctx.strokeStyle=fade;ctx.lineWidth=1.5+w*.8;ctx.stroke();
        }
      }
    }
    smokeFrame=requestAnimationFrame(smoke);
  }
  function sync(){updateIncense();updateJourney();if(burning&&!smokeFrame&&!document.hidden&&!reduced.matches)smokeFrame=requestAnimationFrame(smoke);}
  new MutationObserver(sync).observe($('incTime'),{childList:true,subtree:true});
  new MutationObserver(updateJourney).observe($('heroBar'),{childList:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(smokeFrame);smokeFrame=0;cancelAnimationFrame(walkingFrame);journey.classList.remove('walking');if(target!==null)place(target);}else sync();});
  reduced.addEventListener('change',()=>{if(reduced.matches){cancelAnimationFrame(walkingFrame);journey.classList.remove('walking');if(target!==null)place(target);cancelAnimationFrame(smokeFrame);smokeFrame=0;ctx.clearRect(0,0,400,330);}sync();});
  // Scene home and task workspace are separate routes, using the same live data.
  const entrance=node('button','pavilion-entrance','<span aria-hidden="true">⌂</span><b>听松亭</b><small>进入今日任务</small>');entrance.id='pavilionEntrance';entrance.type='button';journey.append(entrance);
  const destinations=node('nav','world-destinations','<button type="button" data-world="focus">静修堂 · 专注</button><button type="button" data-world="health">归元谷 · 身体</button><button type="button" data-world="systems">山河图 · 全部系统</button>');destinations.setAttribute('aria-label','场景目的地');journey.append(destinations);
  const back=node('button','world-return','← 返回山景首页');back.type='button';back.id='worldReturn';document.querySelector('.wrap > header').before(back);
  $('cameraTasks').textContent='本期总览';$('journeyNext').hidden=true;$('journeyGo').textContent='进入今日任务';
  function applyRoute(){
    const home=!['#today','#systems','#health','#study'].includes(location.hash);
    if(worldRoom.open)worldRoom.close();
    const taskView=location.hash==='#today';
    document.documentElement.classList.toggle('game-home',home);
    document.documentElement.classList.toggle('game-tasks',taskView);
    journey.hidden=!home&&!taskView;
    target=null;
    if(home){camera.follow=false;camera.zoom=1;camera.x=768;camera.y=512;requestAnimationFrame(cameraLayout);}
    else if(taskView){
      $('viewMap').classList.add('hidden');$('viewToday').classList.remove('hidden');
      camera.follow=true;camera.zoom=1.5;requestAnimationFrame(cameraLayout);
    }
    else gotoMap(location.hash==='#health'?'health':location.hash==='#study'?'study':'home');
    updateJourney();scrollTo(0,0);
  }
  function navigate(hash){if(location.hash===hash)applyRoute();else location.hash=hash;}
  entrance.onclick=()=>navigate('#today');back.onclick=()=>navigate('#home');$('journeyGo').onclick=()=>navigate('#today');
  destinations.onclick=e=>{const dest=e.target.dataset.world;if(dest==='focus'){navigate('#today');roomButton.click();}else if(dest)navigate('#'+dest);};
  $('openMap').addEventListener('click',e=>{e.stopImmediatePropagation();navigate('#home');},true);$('openMap').title='返回山景首页';$('openMap').setAttribute('aria-label','返回山景首页');
  $('closeMap').addEventListener('click',()=>navigate('#today'));
  window.addEventListener('hashchange',applyRoute);
  function visitCamp(index){
    const stage=window.PoxueRealm?.view().stage||0;
    if(!Number.isInteger(index)||index<0||index>stage)return;
    const reveal=()=>requestAnimationFrame(()=>{camera.follow=false;camera.zoom=2;const at=path.getPointAtLength(index/4*length);camera.x=at.x;camera.y=at.y;drawCamera();});
    const changed=location.hash!=='#home';if(changed)window.addEventListener('hashchange',reveal,{once:true});
    navigate('#home');if(!changed)reveal();
  }
  function visitTask(key){
    const hash=key.slice(0,10)===todayStr()?'#today':'#study';
    const reveal=()=>requestAnimationFrame(()=>{
      const list=$(hash==='#today'?'taskList':'taskListAll');
      const row=[...list.querySelectorAll('.quest')].find(n=>n.dataset.key===key);
      if(row){row.scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});row.classList.add('realm-task-target');setTimeout(()=>row.classList.remove('realm-task-target'),2500);}
    });
    const changed=location.hash!==hash;if(changed)window.addEventListener('hashchange',reveal,{once:true});
    navigate(hash);if(!changed)reveal();
  }
  window.PoxueWorld={today:()=>navigate('#today'),home:()=>navigate('#home'),visitCamp,task:visitTask};
  window.addEventListener('summit-play-realm-change',updateJourney);
  window.addEventListener('summit-play-realm-breakthrough',e=>{
    const v=e.detail;
    // Keep the newly gained segment visible even when the task page is being left.
    requestAnimationFrame(()=>{
      if(!reduced.matches){place(Math.max(0,(v.stage-1+.84)/4));camera.follow=true;camera.zoom=1.6;climb(v.position,false);target=v.position;}
      journey.classList.add('realm-breaking');
      const banner=node('div','realm-break-banner');banner.setAttribute('role','status');
      const label=node('span','');label.textContent='破境';const title=node('b','');title.textContent=v.name;const note=node('span','');note.textContent=v.region+'已解锁';banner.append(label,title,note);document.body.append(banner);
      setTimeout(()=>{banner.remove();journey.classList.remove('realm-breaking');},5000);
    });
  });
  applyRoute();setInterval(sync,1000);sync();
})();
