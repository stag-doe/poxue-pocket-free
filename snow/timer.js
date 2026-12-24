'use strict';
const reviewedQuotes=Object.fromEntries(['change','selfTrust','curiosity','stuck','focus','courage','rest','accept','explore','progress','finish'].map((tag,i)=>[tag,[DROP_QUOTES[i],DROP_QUOTES[(i+2)%DROP_QUOTES.length]]]));
window.foxActiveCards=function(){
 const out=[],counts={};
 try{
  const {cards}=JSON.parse(localStorage.getItem('summit-demo-care-v2')||'{}');
  for(const c of cards||[]){
   if(c?.status!=='active'||!['accept','stuck','rest','focus','progress'].includes(c.mode)||typeof c.text!=='string')continue;
   const text=c.text.trim();
   if(!text||text.length>120||/[\x00-\x08\x0b-\x1f]|必须|懒散|任性|自欺|拼命|不许休息|不能松懈|别人都/.test(text.replace(/\r\n/g,'\n'))||out.some(q=>q.text===text))continue;
   if((counts[c.mode]||0)>=3)continue;
   out.push({mode:c.mode,text});counts[c.mode]=(counts[c.mode]||0)+1;
  }
 }catch{}
 return out;
};
function selectContextQuote(kind){
 const pool=window.foxActiveCards().filter(c=>c.mode===kind).map(c=>({t:c.text,s:'你收藏的原文'})).concat(reviewedQuotes[kind]||[]).filter(q=>q&&q.t);if(!pool.length)return null;
 let seen=[];try{seen=JSON.parse(localStorage.getItem('summit-play-reviewed-recent')||'[]');if(!Array.isArray(seen))seen=[];}catch{}
 const q=pool.find(q=>!seen.includes(q.t))||pool.filter(q=>q.t!==seen.at(-1)).sort((a,b)=>seen.lastIndexOf(a.t)-seen.lastIndexOf(b.t))[0];if(!q)return null;
 try{localStorage.setItem('summit-play-reviewed-recent',JSON.stringify([...seen.filter(t=>t!==q.t),q.t].slice(-20)));}catch{}
 return q;
}
(()=>{
 const $=id=>document.getElementById(id),card=$('shFocus'),room=$('ritualRoom');
 if(card&&room){
  const bar=document.createElement('div');bar.id='focusCompact';
  const action=document.createElement('button');action.id='focusAction';action.type='button';
  const view=$('enterRitual');view.textContent='全屏看香';view.setAttribute('aria-label','全屏看香');view.className='focus-view';
  $('shTasks').prepend(bar);bar.append(action,view);room.append(card);
  view.onclick=()=>{room.showModal();room.querySelector('.ritual-close').focus()};
  action.onclick=()=>{if(pendingLevel){$('lvOverlay').classList.add('show');return;}const b=$('lightBtn')||$('stopBtn')||$('snuffBtn');b?.click();sync()};
  function sync(){
   action.textContent=pendingLevel?'香已燃完 · 收功':focus.active?$('incTime').textContent+' · 结束':'开始专注';
   action.title=focus.active?'结束本次计时':'按当前模式开始，默认25分钟';
  }
  sync();setInterval(sync,500);
 }
 const trigger=$('openCorpus'),dialog=$('corpusDialog');
 if(trigger&&dialog){
  const fold=document.createElement('details');fold.id='contextSupport';const summary=document.createElement('summary');summary.textContent='需要一点支持';fold.append(summary,trigger);$('shTasks').append(fold);
  trigger.textContent='情境补给';dialog.setAttribute('aria-label','情境补给');
  const heading=dialog.querySelector('h2');heading.textContent='需要时，选一段';
  const select=dialog.querySelector('select'),list=dialog.lastElementChild;select.replaceChildren();
  const labels={stuck:'学习卡住',focus:'想集中注意',courage:'想试一试',rest:'累了，放轻一点',accept:'自责或怀疑自己',explore:'重新找到想探索的',progress:'完成了一步',finish:'回看一段成果'};
  labels.selfTrust='坚持自己';labels.curiosity='深入探索';labels.change='想改变现状';
  select.add(new Option('选择现在的情境',''));
  for(const [value,label]of Object.entries(labels))select.add(new Option(label,value));
  function draw(){
   list.replaceChildren();const kind=select.value;
   if(!kind){list.textContent='还不知道你此刻的状态，先不推荐。';return;}
   const q=selectContextQuote(kind);
   if(!q){list.textContent='这个情境的精选内容最近已经看过，先不重复推送。';return;}
   const why=document.createElement('small');why.textContent='按你选择的“'+labels[kind]+'”选取';
   const body=document.createElement('p');body.style.whiteSpace='pre-wrap';body.textContent=q.t;
   const source=document.createElement('small');source.textContent=q.s;list.append(why,body,source);
  }
  select.onchange=draw;trigger.onclick=()=>{select.value=focus.active?'focus':'';draw();dialog.showModal()};
 }
})();
