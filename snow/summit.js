/* Daily overworld. Saves, milestones and rewards stay with the original game. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),root=document.documentElement,world=window.PoxueWorld;
if(!world||!$('taskList')||!$('focusCompact')||$('snowWorld'))return;
const el=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt!=null)n.textContent=txt;return n};
const map=el('div','');map.id='snowWorld';map.hidden=true;
map.innerHTML=`
<div id="swTerrain"><div id="swScene">
<svg viewBox="0 0 1672 941" preserveAspectRatio="none" aria-hidden="true">
 <path id="swRoute" d="M409 849 Q422 808 555 766 C820 671 484 674 521 616 Q534 590 767 549 Q870 495 952 519 C1180 463 904 445 913 411 S1230 348 1114 301 L1030 263 Q1020 236 1148 185"/>
 <path id="swLight"/>
</svg>

<div id="swGates" aria-hidden="true"></div>
<div id="swHiker" role="img" aria-label="登山者"><div id="swStride"></div></div><img id="swFox" src="fox.png" alt="随行的小雪狐" draggable="false"></div><div id="swSnow" aria-hidden="true"></div><button id="swView" type="button" aria-pressed="false">看全山</button>
</div>
<div id="swPlayer"><button id="swRealm" title="查看修行境界"><img src="summit.ico" alt=""><span><b>玄雪峰</b><small id="swLevel"></small></span></button>
<div id="swBars">
<span>时间</span><i><em id="swTime"></em></i><b id="swHour"></b></div><div id="swPause"></div></div>
<nav id="swChoices" aria-label="自由选择今日任务"><div id="swChoiceHead">今日任务 · 自由选择</div><div id="swChoicesList"></div></nav>
<section id="swJournal" aria-label="任务详情">
<div id="swTop"><button type="button" id="swDate" title="切换昨天与今天"></button><button type="button" id="swDaily" aria-haspopup="dialog">每日领取</button><span id="swSilver"></span></div>
<div id="swProgress"><div>今日进度 <span id="swBonusLabel"></span><b id="swPct"></b></div>
<div class="swTrack"><i id="swTask"></i><i id="swBonus"></i></div></div>
<dialog id="swGift" aria-labelledby="swGiftTitle">
 <div class="giftHead"><h2 id="swGiftTitle">每日领取</h2><button type="button" id="swGiftClose" aria-label="关闭每日领取">×</button></div>
 <p>做到哪项就领哪项。少一项也不影响登顶。</p>
 <div id="swGiftRows"></div>
 <footer id="swGiftStatus" role="status"></footer>
</dialog>
<div id="swLine"><button id="swPrev" aria-label="上一项任务">‹</button><span id="swNumber" aria-live="polite"></span><button id="swNext" aria-label="下一项任务">›</button></div>
<select id="swPick" aria-label="任意选择今日任务"></select>
<div id="swDetails"><div id="swCourse"></div><h2 id="swName"></h2><div id="swUnits"></div></div>
<div id="swBottom"><div id="swEarn"></div><button id="swDo"></button><div id="swActions"><button id="swUndo">↶ 撤销一步</button><button id="swBook">任务簿</button><button id="swAdd">＋ 添任务</button></div></div>
</section>
<div id="swDock"><button id="swHome"><svg viewBox="0 0 24 24"><path d="M2 11 12 3l10 8M5 10v11h14V10M10 21v-7h4v7"/></svg>山门</button><button id="swSystems"><svg viewBox="0 0 24 24"><path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/></svg>山河图</button><div id="swFocus"></div></div>
<div id="swNotice" role="status"></div>`;
document.body.append(map);
// Optional rewards share the silver ledger. No entries in the task list or completion flags.
const gifts=[['meals','按时吃饭'],['sleep','早睡早起'],['nap','充实午睡'],['food','健康饮食']];
const gift=$('swGift'),giftRows=$('swGiftRows');
let giftDay='';
function renderGifts(){
 giftDay=todayStr();
 const buttons=giftRows.querySelectorAll('button');
 let earned=0;
 gifts.forEach(([key,name],i)=>{
  const b=buttons[i],claimed=hasLog('daily:'+giftDay+':'+key);
  if(claimed)earned+=COIN.health;
  b.disabled=claimed;
  b.textContent=claimed?'✓ 已领取':'领取 +'+COIN.health+' 银';
  b.setAttribute('aria-label',name+'，'+b.textContent);
 });
 $('swGiftStatus').textContent=giftDay.slice(5).replace('-',' 月 ')+' 日　·　今日已领 '+earned+' 银　·　零点更新';
}
function claimGift(key){
 const day=todayStr(),id='daily:'+day+':'+key;
 if(day!==giftDay||hasLog(id)){renderGifts();return}
 const entry={id,type:'health',c:COIN.health,at:nowIso()};
 try{
  // Never overwrite another tab's newer ledger or grant the same day's reward twice.
  const stored=JSON.parse(localStorage.getItem(K.log)||'[]');
  if(JSON.stringify(stored)!==JSON.stringify(log)){
   $('swGiftStatus').textContent='其他窗口的账本有更新，刷新后再领取。';return;
  }
  localStorage.setItem(K.log,JSON.stringify([...log,entry]));
 }catch{$('swGiftStatus').textContent='未能保存，本次未领取。请稍后再试。';return}
 addLog(entry);renderGifts();render();meter();sndCoin();
}
for(const [key,name] of gifts){
 const row=el('div','giftRow'),button=el('button','');
 button.type='button';button.onclick=()=>claimGift(key);
 row.append(el('span','',name),button);giftRows.append(row);
}
$('swDaily').onclick=()=>{renderGifts();gift.showModal()};
$('swGiftClose').onclick=()=>gift.close();
gift.addEventListener('click',e=>{if(e.target===gift){
 const r=gift.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gift.close();
}});
window.addEventListener('storage',e=>{if(gift.open&&e.key===K.log)$('swGiftStatus').textContent='其他窗口的账本有更新，刷新后再领取。'});
const back=el('button','','返回雪山');back.id='swReturn';back.type='button';$('worldReturn').after(back);
const compact=$('focusCompact'),anchor=document.createComment('focus');compact.before(anchor);
const snow=document.createDocumentFragment();
for(let i=0;i<56;i++){const n=el('i','');n.style.cssText='left:'+((i*73)%101)+'%;animation-duration:'+(10+i%13)+'s;animation-delay:-'+(i%23)+'s';snow.append(n)}
$('swSnow').append(snow);
const route=$('swRoute'),length=route.getTotalLength();
$('swLight').setAttribute('d',route.getAttribute('d'));
// Equal vertical steps on a winding path. Selection never participates in this calculation.
const foot=route.getPointAtLength(0).y,peak=route.getPointAtLength(length).y;
function distanceFor(level,total){
 if(!level||!total)return 0;
 if(level>=total)return length;
 const y=foot-(foot-peak)*level/total;
 let lo=0,hi=length;
 for(let i=0;i<18;i++){const mid=(lo+hi)/2;if(route.getPointAtLength(mid).y>y)lo=mid;else hi=mid}
 return hi;
}
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let frame=0,at=null,selection='',records=[],writing=false,timer,previousDay='',inBook=false,addFromMap=false;
const compactView=matchMedia('(max-width:790px),(max-aspect-ratio:1/1)');
const scene=$('swScene'),hiker=$('swHiker'),stride=$('swStride'),fox=$('swFox'),view=$('swView');
let destination=null,overview=false,mix=0,zoomFrame=0;
function place(n,p){n.style.left=p.x/16.72+'%';n.style.top=p.y/9.41+'%'}
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const point=s=>route.getPointAtLength(clamp(s,0,length));
function camera(p){
 const progress=clamp((foot-p.y)/(foot-peak),0,1);
 const k=1-mix,narrow=compactView.matches;
 const zoom=1+k*(.42+progress*1.04);
 // Track the broad ascent, letting the walker cross the frame on switchbacks.
 const aimX=(narrow?.51:.425)+.07*progress;
 const centerX=(p.x*.64+(.36*(409+739*progress)))/1672;
 const x=clamp(aimX-centerX*zoom,1-zoom,0);
 const y=clamp(.71-progress*.19-p.y/941*zoom,1-zoom,0);
 scene.style.transform='translate3d('+100*x+'%,'+100*y+'%,0) scale('+zoom+')';
 scene.style.setProperty('--unit',String(1/zoom));
 scene.style.setProperty('--figure',String((1+.22*k*progress-.28*mix)/zoom));
 scene.style.setProperty('--air',String(k*progress));
}
function drawAt(s,walking,delta){
 const p=point(s),front=point(s+9),back=point(s-9);
 const facing=(front.x>=back.x?1:-1)*(walking&&delta<0?-1:1);
 place(hiker,p);
 const f=walking?Math.floor(Math.abs(delta)/23)%4:0;
 stride.style.backgroundPosition=(f%2?'100%':'0%')+' '+(f>1?'100%':'0%');
 stride.style.transform='scaleX('+facing+')';
 // The companion rounds each bend after the hiker, then catches up at the stop.
 const trail=walking?Math.sign(delta)*Math.min(38,Math.abs(delta)*.55,Math.abs(destination-s)*.55):0;
 const q=point(s-trail);
 place(fox,q);
 const slope=point(s+38).x-point(s-38).x;
 const side=clamp(slope/28,-1,1);
 fox.style.setProperty('--flank',(-109*side)+'%');
 fox.style.setProperty('--rise',(13+50*(1-Math.abs(side))+34*clamp((s-length+90)/90,0,1))+'%');
 fox.style.setProperty('--hop',walking?(-4*Math.abs(Math.sin(delta/14)))+'px':'0px');
 $('swLight').style.strokeDasharray=s+' '+(length+1);
 camera(p);
}
function travel(to){
 if(to===destination&&at!==null)return;
 destination=to;cancelAnimationFrame(frame);
 const from=at??to,start=performance.now(),distance=Math.abs(to-from);
 const dur=reduced.matches||distance<.1?0:clamp(distance*6,820,3400);
 function step(now){
  const t=dur?clamp((now-start)/dur,0,1):1;
  at=from+(to-from)*(.5-.5*Math.cos(Math.PI*t));
  drawAt(at,t<1,at-from);
  if(t<1)frame=requestAnimationFrame(step);
 }
 step(start);
}
view.onclick=()=>{
 overview=!overview;view.textContent=overview?'跟随登山者':'看全山';
 view.setAttribute('aria-pressed',String(overview));
 cancelAnimationFrame(zoomFrame);
 const t0=performance.now(),initial=mix,target=Number(overview);
 function focus(now){
  const f=reduced.matches?1:clamp((now-t0)/700,0,1);
  mix=initial+(target-initial)*(.5-.5*Math.cos(Math.PI*f));
  camera(point(at??0));if(f<1)zoomFrame=requestAnimationFrame(focus);
 }
 focus(t0);
};
compactView.addEventListener('change',()=>camera(point(at??0)));

function msg(s){const n=$('swNotice');n.textContent=s;n.hidden=false;clearTimeout(timer);timer=setTimeout(()=>{n.hidden=true},2200)}
let chosenDay='', chosenOn='';
function journalDay(){
 const now=new Date(),today=todayStr();
 now.setDate(now.getDate()-1);
 const yesterday=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 if(chosenOn===today && chosenDay)return chosenDay;
 return now.getHours()*60+now.getMinutes()<520 && !tasksOf(today).some(r=>!r.t.optional) && tasksOf(yesterday).length ? yesterday : today;
}
$('swDate').onclick=()=>{
 const now=new Date();now.setDate(now.getDate()-1);
 const yesterday=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 const target=journalDay()===todayStr()?yesterday:todayStr();
 chosenOn=todayStr();chosenDay=target;paint();
};
function meter(){
 if(!map.hidden&&previousDay!==journalDay()){paint();return}
 const pct=$('paceFill').style.width||'0%';
 $('swHour').textContent=pct;$('swTime').style.width=pct;
 $('swPause').textContent=$('paceFill').dataset.pause||'';
 const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 $('swBars').title='今日计时段（休息时暂停）\n'+schedFor(todayStr()).map(w=>hm(w.s)+'–'+hm(w.e)).join('\n');
 const task=dayFrac(previousDay),base=task===null?0:task===1?100:Math.min(99,Math.round(task*100));
 const bonus=5*records.filter(r=>r.t.optional&&r.ok).length,total=base+bonus;
 $('swPct').textContent=task===null&&!bonus?'—':total+'%';
 $('swBonusLabel').textContent=bonus?'含附加 +'+bonus+'%':'';
 $('swTask').style.width=base*100/Math.max(100,total)+'%';
 $('swBonus').style.width=bonus*100/Math.max(100,total)+'%';
 $('swLevel').textContent=$('realmEntry')?.textContent||'今日修行';
 $('swSilver').textContent='◈ '+$('coinNum').textContent+' 银';
}
function select(i){
 if(!records[i]||writing)return;
 selection=records[i].key;paint();$('swDetails').scrollTop=0;
 document.dispatchEvent(new CustomEvent('summit-play-task-selected',{detail:{key:selection}}));
}
$('swPick').onchange=e=>select(e.target.selectedIndex);
let choiceSignature='',climbSignature='';
function drawChoices(item){
 const list=$('swChoicesList'),pick=$('swPick');
 const sig=JSON.stringify(records.map(r=>[r.key,r.t.text,r.ok,r.t.optional,r.t.switchTask,r.t.reading]));
 if(sig!==choiceSignature){
  choiceSignature=sig;
  const scroll=list.scrollTop,focused=list.contains(document.activeElement);
  list.replaceChildren();pick.replaceChildren();
  records.forEach((r,i)=>{
   const b=el('button','swChoice'+(r.ok?' cleared':''));b.type='button';b.title=r.t.text;if(r.t.switchTask)b.classList.add('swSwitch');
   if(r.t.reading&&!records[i-1]?.t.reading)b.classList.add('swExtraStart','joBook');else if(r.t.optional && !records[i-1]?.t.optional)b.classList.add('swExtraStart');
   b.append(el('span','',r.ok?'✓':'◇'),el('span','',r.t.text));
   b.setAttribute('aria-label',(r.t.switchTask?'换脑子 · ':'')+r.t.text+(r.ok?'，已完成':''));
   b.onclick=()=>select(i);list.append(b);
   pick.add(new Option((r.t.switchTask?'换脑子 · ':r.t.reading?'附加阅读 · ':r.t.optional?'附加 · ':'')+(r.ok?'✓ ':'')+r.t.text,r.key));
  });
  list.scrollTop=scroll;
  if(focused)list.children[records.indexOf(item)]?.focus({preventScroll:true});
 }
 $('swChoices').hidden=pick.hidden=!item;
 pick.disabled=writing;pick.value=selection;
 for(const [i,b] of Array.from(list.children).entries()){
  b.setAttribute('aria-pressed',String(records[i]===item));
  if(records[i]===item && list.clientHeight){
   const y=b.offsetTop;
   if(y<list.scrollTop)list.scrollTop=y;
   else if(y+b.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=y+b.offsetHeight-list.clientHeight;
  }
 }
}
function drawClimb(level,count){
 const sig=level+'/'+count;
 if(sig!==climbSignature){
  climbSignature=sig;
  const gates=$('swGates');gates.replaceChildren();
  // Dense lists retain exact movement but only label a few waypoints.
  const stride=Math.max(1,Math.ceil(count/12));
  for(let i=1;i<=count;i++){
   if(i%stride && i!==count && i!==level)continue;
   const gate=el('i','swGate'+(i<=level?' lit':'')+(i===level?' here':''));
   place(gate,route.getPointAtLength(distanceFor(i,count)));gates.append(gate);
  }
 }
 $('swHiker').setAttribute('aria-label','登山者，已攀登 '+level+' 级');
 travel(distanceFor(level,count));
}
let lastStep=null;
function act(item,unit,ev){
 if(writing||item.key!==selection||journalDay()!==previousDay||map.hidden)return;
 const {key,t}=item,was=unitDone(key,t,unit),uid=done[key]?key:unit.uid;
 writing=true;const before=balance();
 try{toggleUnit(key,t,uid,ev.currentTarget,ev);
 lastStep=was?null:{key,uid,stamp:done[uid]};
 const cleared=taskDone(key,t);
 if(!was&&cleared){
  const top=!t.optional&&records.filter(r=>!r.t.optional).every(r=>taskDone(r.key,r.t));
  msg((t.optional?'附加 +5%':top?'今日登顶':'登高一级')+'　+'+(balance()-before)+' 银');
 }else if(was)msg('已撤销 · 进度已更新');
 }finally{paint();setTimeout(()=>{writing=false;paint()},350)}
}
function paint(){
 if(map.hidden)return;
 const day=journalDay();
 if(gift.open&&todayStr()!==giftDay)renderGifts();
 if(day!==previousDay){selection='';previousDay=day;at=null;lastStep=null}
 records=tasksOf(day).map(({key,t})=>({key,t,us:units(key,t),ok:taskDone(key,t)})).filter(r=>r.us.length).sort((a,b)=>Number(!!a.t.optional)-Number(!!b.t.optional)||Number(!!a.t.reading)-Number(!!b.t.reading)||(a.t.noteOrder??100)-(b.t.noteOrder??100));
 const main=records.filter(r=>!r.t.optional);
 const item=records.find(r=>r.key===selection)||main.find(r=>!r.ok)||main.at(-1)||records[0];
 selection=item?.key||'';const count=main.length,level=main.filter(r=>r.ok).length;
 const all=count>0&&level===count;
 $('swDate').textContent=day.slice(5,7)+'月'+day.slice(8)+'日 · '+(all?'已登顶':day===todayStr()?'今日行程':'昨日行程')+' ⇄';
 $('swProgress').firstElementChild.firstChild.nodeValue=day===todayStr()?'今日进度 ':'昨日进度 ';
 $('swDate').title=day===todayStr()?'查看昨天':'返回今天';
 meter();
 drawChoices(item);drawClimb(level,count);
 $('swNumber').textContent=item?.t.optional?'附加 · 选做':item?'已登 '+level+' / '+count+' 级':'听松驿';
 $('swPrev').disabled=$('swNext').disabled=writing||records.length<2;
 const rows=$('swUnits'),go=$('swDo'),undo=$('swUndo');rows.replaceChildren();
 undo.disabled=go.disabled=writing;
 if(!item){
  $('swCourse').classList.remove('swSwitch');$('swCourse').textContent='雪灵狐在等你';$('swName').textContent='今日从哪一步出发？';
  $('swEarn').textContent='每完成一项任务，登高一级。';go.textContent='写下任务';go.onclick=()=>book(true);undo.disabled=true;return;
 }
 const {key,t,us,ok}=item,completed=us.filter(u=>unitDone(key,t,u));
 $('swCourse').classList.toggle('swSwitch',!!t.switchTask);
 $('swCourse').textContent=(t.switchTask?'换脑子':t.optional?'附加 · 完成 +5%':t.line==='side'?'副线':t.line==='main'?'主线':'日常')+'　·　'+courseOf(t.course).name;
 $('swName').textContent=t.text;
 const groups=new Map();
 us.forEach(u=>{if(!groups.has(u.tok))groups.set(u.tok,[]);groups.get(u.tok).push(u)});
 for(const group of groups.values()){
  const next=group.find(u=>!unitDone(key,t,u)),n=group.filter(u=>unitDone(key,t,u)).length;
  const b=el('button','swStep'+(!next?' checked':''));
  b.append(el('span','',next?'◇':'◆'),el('span','',group[0].label||'任务进度'),el('span','',n+' / '+group.length));
  if(group.length===3){
   b.style.background='linear-gradient(to right,#82dfff33 '+n*100/3+'%,transparent '+n*100/3+'%)';
   b.setAttribute('aria-label',(group[0].label||t.text)+'，已完成 '+n+'/3'+(next?'，点击加一份':''));
  }
  b.disabled=!next||writing;b.title=next?(group.length===3?'记入三分之一':'完成这一步'):'已完成';b.onclick=e=>act(item,next,e);rows.append(b);
 }
 $('swEarn').textContent=t.optional?(ok?'已加 5% · 额外收获':'随心选做，不影响登顶'):ok?(all?'山灯已尽亮，今日登顶':'已完成 · 可任选另一项'):us.some(u=>u.share)?'做题每点一次记 ⅓ · 完成整项升一级':'每步 +'+COIN.sub*wOf(key,t)+' 银　·　完成整项升一级';
 const recent=lastStep&&lastStep.stamp&&done[lastStep.uid]===lastStep.stamp&&records.find(r=>r.key===lastStep.key);
 const previous=recent&&recent.us.find(u=>u.uid===lastStep.uid);
 undo.disabled=writing||!completed.length;
 undo.onclick=e=>act(item,recent===item&&previous||completed.at(-1),e);
 go.textContent=ok?(records.every(r=>r.ok)||all?'回到山门':'任选未完成项'):us.find(u=>!unitDone(key,t,u))?.share?'记入 ⅓ 进度':us.length-completed.length===1?'完成这一项':'完成下一步';
 go.onclick=ok?()=>{
  if(all||records.every(r=>r.ok)){world.home();return}
  if(compactView.matches){$('swPick').focus();try{$('swPick').showPicker?.()}catch{}return}
  const next=$('swChoicesList').querySelector('.swChoice:not(.cleared)');
  next?.focus();next?.scrollIntoView({block:'nearest'});msg('从左侧任选一项');
 }:e=>act(item,us.find(u=>!unitDone(key,t,u)),e);
}
function show(){
 const daily=location.hash==='#today';if(!daily){inBook=false;addFromMap=false}
 if(gift.open&&(!daily||inBook))gift.close();
 map.hidden=!daily||inBook;root.classList.toggle('snowOn',!map.hidden);back.hidden=!daily||!inBook;
 if(map.hidden){if(compact.parentNode===$('swFocus'))anchor.after(compact);cancelAnimationFrame(frame);destination=null;return}
 if(compact.parentNode!==$('swFocus'))$('swFocus').append(compact);paint();
}
function book(add=false){
 inBook=true;addFromMap=add;show();
 if(add){document.querySelector('#shTasks .add-task-wrap').open=true;$('addTaskForm').classList.remove('hidden');$('atText').focus()}
 (add?$('atText'):$('shTasks')).scrollIntoView({block:add?'center':'start'});
}
$('atSubmit').addEventListener('click',()=>{if(addFromMap&&$('addTaskForm').classList.contains('hidden')){chosenOn=chosenDay=todayStr();selection=tasksOf(todayStr()).at(-1)?.key;back.click()}});
back.onclick=()=>{inBook=false;addFromMap=false;show();scrollTo(0,0)};
$('swBook').onclick=()=>book();$('swAdd').onclick=()=>book(true);$('swHome').onclick=()=>world.home();
$('swSystems').onclick=()=>{location.hash='systems'};$('swRealm').onclick=()=>$('realmEntry')?.click();
$('swPrev').onclick=()=>select((records.findIndex(r=>r.key===selection)+records.length-1)%records.length);
$('swNext').onclick=()=>select((records.findIndex(r=>r.key===selection)+1)%records.length);
const openTask=world.task;world.task=key=>{if(String(key).slice(0,10)===todayStr()){chosenOn=chosenDay=todayStr();selection=key;inBook=false;world.today();show()}else openTask(key)};
window.addEventListener('hashchange',show);
new MutationObserver(paint).observe($('taskList'),{childList:true});
new MutationObserver(()=>{if(!map.hidden)meter()}).observe($('paceFill'),{attributes:true,attributeFilter:['style','data-pause']});
window.addEventListener('summit-play-realm-change',()=>{if(!map.hidden)meter()});
setInterval(()=>{if(!map.hidden&&journalDay()!==previousDay)paint()},15000);
show();
})();

;(()=>{
 const names=['阅读','写作','编程','复盘'];
 const days=genDates(CFG.dates[0],7),exams={4:'小测',6:'总结'};
 const plan=[[1,0.5,1,0.5],[1,1,1,0],[0.5,0.5,1,1],[1,0,1,1],[1,0.5,1,0.5],[1,0.5,1,0.5],[0.5,0.5,1,1]];
 const dates=[4,4,6,6].map(i=>days[i].slice(5).replace('-','/'));
 const root=document.getElementById('swProgress');if(!root)return;
 const button=document.createElement('button');button.id='joBars';root.after(button);
 const dlg=document.createElement('dialog');dlg.id='joTable';document.body.append(dlg);
 const fmt=n=>Number(n.toFixed(2)),key=P+'example-week-minutes';
 const read=()=>JSON.parse(localStorage.getItem(key)||'{}');
 const subjects=names.map((_,i)=>({i,events:[i<2?4:6]}));
 button.type='button';
 button.setAttribute('aria-haspopup','dialog');
 dlg.setAttribute('aria-label','示例周计划时长表');
 const remaining=(event,today)=>Math.round((Date.parse(days[event])-Date.parse(today))/86400000);
 function update(){
  const values=read(),today=todayStr(),ix=days.indexOf(today);
  const next=Object.keys(exams).map(Number).find(k=>days[k]>=today);
  const fraction=expectedFrac(new Date());
  const daily=ix<0?'': '今日 '+plan[ix].reduce((a,b)=>a+b,0)+' h';
  const rows=subjects.map(({i,events})=>{
   const total=plan.reduce((s,r)=>s+r[i],0);
   const actual=days.reduce((s,d)=>s+Math.max(0,Number(values[d+'-'+i])||0),0)/60;
   const target=plan.reduce((s,r,k)=>s+r[i]*(days[k]<today?1:days[k]===today?fraction:0),0);
   const pct=Math.min(100,actual/total*100);
   const datesLeft=events.map(k=>{
    const n=remaining(k,today);
    const label=n<0?'已过':n===0?'今天':n===1?'明天':n+' 天';
    const tag='';
    return '<span data-exam="'+days[k]+'" class="'+(next===k?'joNext':'')+'" title="'+exams[k]+' · '+days[k]+'">'+tag+label+'</span>';
   }).join('<span class="joSep">·</span>');
   return '<span class="joSubject"><span class="joRow"><strong>'+names[i]+'</strong><small>'+fmt(actual)+' / '+total+' h</small><span class="joCountdown">'+datesLeft+'</span></span>'+
     '<span class="joRail" title="已记录 '+fmt(pct)+'% · 计划 '+fmt(target/total*100)+'%"><i style="width:'+pct+'%"></i><b style="left:'+target/total*100+'%"></b></span></span>';
  }).join('');
  const n=next===undefined?null:remaining(next,today);
  const countdown=n===null?'':exams[next]+' · '+(n===0?'今天':n===1?'明天':n+' 天');
  button.innerHTML='<span>示例周计划</span><span class="joNext">'+countdown+'</span><span>记时长 ›</span>';
  button.title='查看各科进度与倒计时，记录复习时长';
  if(!dlg.open)return;
  dlg.querySelector('#joOverview').innerHTML='<span class="joHead"><strong>各科进度</strong><small>'+daily+'</small></span>'+rows+
    '<span class="joLegend"><i></i>已复习 <b></b>计划位置</span>';
 }
 button.onclick=()=>{
 const values=read();
 dlg.innerHTML='<form method="dialog"><button>关闭 ×</button>示例周计划 · 21 小时</form><section id="joOverview"></section><p>每格上方为计划小时，下方填实际分钟，自动保存。金线随当天学习时段推进，休息时暂停。</p><div class="joGrid"><table><thead><tr><th>日期</th>'+names.map((n,i)=>'<th>'+n+'<br><small>'+dates[i]+' 目标</small></th>').join('')+'</tr></thead><tbody>'+days.map((d,k)=>'<tr class="'+(d===todayStr()?'joToday':'')+'"><th>'+d.slice(5).replace('-','/')+(exams[k]?'<br>'+exams[k]+ '':'')+'</th>'+plan[k].map((v,i)=>'<td>'+(v?v+' h':'—')+'<br><input aria-label="'+d+names[i]+'分钟" data-k="'+d+'-'+i+'" type="number" min="0" max="1440" placeholder="分钟" value="'+(Number(values[d+'-'+i])||'')+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 dlg.showModal();update();dlg.scrollTop=0;
 const grid=dlg.querySelector('.joGrid'),row=grid.querySelector('.joToday');
 if(row)grid.scrollTop=row.getBoundingClientRect().top-grid.getBoundingClientRect().top-grid.querySelector('thead').offsetHeight;
 };
 dlg.oninput=e=>{const t=e.target;if(!t.dataset.k||!t.validity.valid)return;const v=read();v[t.dataset.k]=Number(t.value);localStorage.setItem(key,JSON.stringify(v));update()};
 update();setInterval(update,60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
 window.addEventListener('storage',e=>{if(e.key===key)update()});
})();