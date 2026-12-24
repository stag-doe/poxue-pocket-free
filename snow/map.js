/* Visual layer only. Move existing nodes so their original listeners and saves survive. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const el = (tag, cls, html) => { const n=document.createElement(tag); n.className=cls; if(html)n.innerHTML=html; return n; };
  root.classList.add('shanhe');
  document.title='破雪登峰 · 山河晨光';
  const header=document.querySelector('.wrap > header');
  const motto=el('p','sh-motto','山高路远，也从今日这一步开始。');header.append(motto);
  const tasks=$('taskList').closest('section');tasks.id='shTasks';
  const hero=document.querySelector('#viewToday .hero');hero.id='shProgress';
  const duo=document.querySelector('#viewToday .duo');
  const focusCard=duo.children[0], mindCard=duo.children[1];
  focusCard.id='shFocus';mindCard.id='shMind';
  const layout=el('div','sh-layout'),main=el('main','sh-main'),side=el('aside','sh-side');
  layout.append(main,side);$('viewToday').prepend(layout);
  main.append(hero,tasks);side.append(focusCard,mindCard);
  duo.remove(); // Empty wrapper only; no user data or feature is removed.
  focusCard.querySelector('.duo-title').textContent='一炷香 · 留给眼前的事';
  const focusHelp=el('details','sh-focus-help','<summary>计时与奖励说明</summary>');focusCard.append(focusHelp);focusHelp.append($('incNote'));
  const focusStats=hero.querySelector('.hero-side');side.append(focusStats);
  const period=el('section','card sh-period','<h2>本期进度</h2>');
  period.append($('slimFill').parentElement,$('weekMini'));side.insertBefore(period,mindCard);
  const entry=$('openMap');entry.title='打开山河图';entry.setAttribute('aria-label','打开山河图');
  entry.innerHTML='<svg viewBox="0 0 60 36" aria-hidden="true"><path d="M2 33 19 8l10 15L40 2l18 31Z" fill="currentColor"/><path d="m12 19 7-11 8 13-8-5Zm20-2L40 2l10 18-10-7Z" fill="#edf2ed"/></svg><span>山河图</span>';
  // The independent desktop fox is the only companion; legacy web supply fox removed.
  const mapHome=$('mapHome');
  mapHome.querySelector('.panel-title').innerHTML='<span>山河图</span><span class="r">三个去处，都可以慢慢走</span>';
  const portals=mapHome.querySelector('.portal-grid');
  const viewport=el('div','sh-map-viewport');viewport.id='shMapViewport';
  const scene=el('div','sh-map-scene');scene.id='shMapScene';
  const art=el('img','sh-map-art');art.src='map.png';art.alt='晨光中的雪峰，石阶蜿蜒向上；左侧花谷溪流，右侧山崖楼阁。';art.draggable=false;
  portals.before(viewport);viewport.append(scene);scene.append(art,portals);
  const quickNav=el('nav','sh-map-quick','<button type="button" data-portal="portalStudy">学业 · 玄雪峰</button><button type="button" data-portal="portalHealth">身体 · 归元谷</button><button type="button" data-portal="portalArch">战绩册</button><small>地图可左右滑动，也可直接选择目的地。</small>');
  quickNav.setAttribute('aria-label','地图目的地');viewport.before(quickNav);quickNav.addEventListener('click',e=>{if(e.target.dataset.portal)$(e.target.dataset.portal).click();});
  const names={portalStudy:'学业 · 玄雪峰',portalHealth:'身体 · 归元谷',portalArch:'战绩册'};
  Object.entries(names).forEach(([id,label])=>$(id).querySelector('.portal-n').textContent=label);
  const trail=el('div','sh-trail');trail.setAttribute('aria-label','本期六段攀登');
  const points=[[56,55],[48,46],[56,37],[50,29],[56,24],[53,19]];
  points.forEach(([x,y],i)=>{const n=el('span','sh-step',String(i+1));n.style.left=x+'%';n.style.top=y+'%';n.title='本期进度达到 '+Math.round((i+1)/6*100)+'%';trail.append(n);});scene.append(trail);
  const toolsBar=el('div','sh-map-tools','<button type="button" id="shZoomIn" aria-label="放大地图">＋</button><button type="button" id="shZoomOut" aria-label="缩小地图">−</button><button type="button" id="shZoomReset">复位</button>');viewport.append(toolsBar);
  const caption=el('div','sh-map-caption','<span id="shTrailText"></span><button type="button" id="shShopOpen">藏宝阁</button>');viewport.append(caption);
  const shop=mapHome.querySelector('.shop');shop.id='shShop';
  const shopFold=el('details','sh-shop-fold');const summary=el('summary','','藏宝阁 · 奖励与原有皮肤');shop.before(shopFold);shopFold.append(summary,shop);
  $('shShopOpen').onclick=()=>{shopFold.open=true;shopFold.scrollIntoView({behavior:'instant',block:'start'});summary.focus();};summary.tabIndex=0;
  const visualSwitch=el('div','sh-visual-switch','<label>界面风格 <select id="shVisualMode"><option value="shanhe">山河晨光</option><option value="classic">原有皮肤</option></select></label><span>仅改变外观，不改变任务、赏银和存档。</span>');shop.prepend(visualSwitch);
  let visualMode='shanhe';try{visualMode=localStorage.getItem('summit-demo-visual-mode')==='classic'?'classic':'shanhe';}catch{}
  const setMode=value=>{root.classList.toggle('shanhe',value==='shanhe');$('shVisualMode').value=value;};setMode(visualMode);
  $('shVisualMode').onchange=e=>{setMode(e.target.value);try{localStorage.setItem('summit-demo-visual-mode',e.target.value);}catch{}};
  let zoom=1;
  function setZoom(next){zoom=Math.max(1,Math.min(1.8,next));scene.style.width=(zoom*100)+'%';$('shZoomIn').disabled=zoom>=1.8;$('shZoomOut').disabled=zoom<=1;}
  $('shZoomIn').onclick=()=>setZoom(+(zoom+.2).toFixed(1));$('shZoomOut').onclick=()=>setZoom(+(zoom-.2).toFixed(1));$('shZoomReset').onclick=()=>{setZoom(1);viewport.scrollTo(0,0);};setZoom(1);
  function syncProgress(){
    const percent=Math.max(0,Math.min(100,parseFloat($('slimFill').style.width)||0));
    const completed=Math.min(6,Math.floor(percent*6/100));
    [...trail.children].forEach((n,i)=>{n.classList.toggle('reached',i<completed);n.setAttribute('aria-label','第'+(i+1)+'段'+(i<completed?'已抵达':'未抵达'));});
    const label='六段攀登 · 已抵达 '+completed+'/6 · 本期 '+Math.round(percent)+'%';
    if($('shTrailText').textContent!==label)$('shTrailText').textContent=label;
  }
  new MutationObserver(syncProgress).observe($('slimFill'),{attributes:true,attributeFilter:['style']});syncProgress();
  // Existing div/span controls gain keyboard support without replacing their click listeners.
  const selectors='.gbtn,.chip.btn,.portal-card,.map-fab,.tadd,.srm:not(.ghost),.voidx,.wchip,.undo3,.mode-sw span';
  function accessibleControls(scope){scope.querySelectorAll(selectors).forEach(n=>{if(n.tagName==='BUTTON')return;n.setAttribute('role','button');n.tabIndex=0;});}
  accessibleControls(document);
  new MutationObserver(()=>accessibleControls($('taskList'))).observe($('taskList'),{childList:true,subtree:true});
  new MutationObserver(()=>accessibleControls($('incBtns'))).observe($('incBtns'),{childList:true});
  document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('[role="button"]')&&!e.target.matches('button')){e.preventDefault();e.target.click();}});
  $('closeMap').addEventListener('click',()=>entry.focus());
})();
