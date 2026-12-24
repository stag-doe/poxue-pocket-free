/* Realm adapter. Existing tasks, silver, corpus and companion remain the owners of their data. */
(()=>{
 'use strict';
 const Core=window.PoxueRealmCore,storeKey=P+'realm-v1';
 const $=id=>document.getElementById(id),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let state=Core.fresh(),fault='';
 function read(){
  const raw=localStorage.getItem(storeKey);
  const next=raw?JSON.parse(raw):Core.fresh();Core.validate(next);return next;
 }
 try{state=read();}catch(e){fault=e.message;}
 function change(fn){
  if(fault)throw Error('境界记录读取异常，请先导出存档；原记录未覆盖。');
  const next=read(),result=fn(next);Core.validate(next);
  localStorage.setItem(storeKey,JSON.stringify(next));state=next;paint();
  window.dispatchEvent(new CustomEvent('summit-play-realm-change'));
  return result;
 }
 function rawTask(key){
  const m=/^(\d{4}-\d{2}-\d{2})-(u?)(\d+)$/.exec(key);
  return m?(m[2]?userPlan[m[1]]:PLAN[m[1]])?.[Number(m[3])]:null;
 }
 function origin(key,t){
  const seen=new Set();let current=key,item=t;
  while(item?.carriedFrom&&!seen.has(current)&&seen.size<32){seen.add(current);current=item.carriedFrom;item=rawTask(current);}
  return /^\d{4}-\d{2}-\d{2}-(?:u)?\d+$/.test(current)?current:key;
 }
 function snapshot(key,t){
  const us=units(key,t);
  return {key,origin:origin(key,t),title:t.text,units:us.map(u=>u.uid),shape:JSON.stringify(us.map(u=>u.uid)),
   ratio:us.length?us.filter(u=>unitDone(key,t,u)).length/us.length:0,weight:wOf(key,t)};
 }
 function allTasks(){
  return [...new Set([...WEEK_DATES,...Object.keys(userPlan),todayStr()])].sort().flatMap(d=>tasksOf(d));
 }
 function challengeComplete(c=state.challenge){
  if(!c)return false;
  const found=tasksOf(c.key.slice(0,10)).find(x=>x.key===c.key);
  return !!found&&taskDone(c.key,found.t)&&c.units.every(uid=>unitDone(c.key,found.t,{uid}));
 }
 function status(message){$('realmStatus').textContent=message;}
 function transactProgress(fn,args){
  const [key,t]=args,before=snapshot(key,t);
  // Save the first snapshot before the user's mutation; old completions are never backfilled.
  try{change(s=>Core.prepare(s,before));}catch(e){status(e.message);}
  const result=fn(...args);
  try{const earned=change(s=>Core.advance(s,before,snapshot(key,t)));if(earned>0)status('修为 +'+format(earned));}
  catch(e){status('任务已记录；修为未保存：'+e.message);}
  return result;
 }
 const oldRow=setRowProgress,oldToggle=toggleUnit;
 setRowProgress=function(...args){return transactProgress(oldRow,args);};
 toggleUnit=function(...args){return transactProgress(oldToggle,args);};

 const panel=document.createElement('dialog');panel.id='realmDialog';panel.className='realm-dialog';
 panel.setAttribute('aria-labelledby','realmTitle');
 panel.innerHTML=`<header class="realm-top"><h2 id="realmTitle">修行境界</h2><button type="button" id="realmClose" aria-label="关闭境界面板">收起</button></header>
 <ol id="realmSteps" class="realm-steps"></ol>
 <section class="realm-current"><span id="realmStage"></span><h3 id="realmName"></h3><p id="realmMeaning"></p><progress id="realmProgress" max="1" value="0" aria-label="本境修为"></progress><p id="realmNumbers"></p></section>
 <section id="realmTrial"><h3 id="realmNext"></h3><div id="realmBound" hidden><strong id="realmTaskTitle"></strong><p id="realmCriterionText"></p><p id="realmTaskState"></p><label class="realm-check"><input id="realmConfirm" type="checkbox">我已达到上面约定的成果标准</label><div class="realm-actions"><button id="realmBreak" type="button">破境</button><button id="realmRebind" type="button">更换任务</button><button id="realmGoTask" type="button">查看任务</button></div></div>
 <form id="realmBindForm"><label for="realmTask">从已有任务里选一项</label><select id="realmTask" required></select><label for="realmCriterion">做到什么，就算突破？</label><input id="realmCriterion" maxlength="500" placeholder="例如：不看答案独立完成，并说明关键思路" required><button type="submit" id="realmBind">设为破境任务</button></form></section>
 <div id="realmVisit" class="realm-actions"></div>
 <p id="realmStatus" role="status" aria-live="polite"></p>
 <details><summary>修为规则与门槛</summary><p>每项任务的总修为 = 权重 × 10。第一次推进时锁定总额，子任务共同分配，撤销重做不重复获得。旧进度不追溯发放；休息不扣修为。</p><p>修为独立于旧赏银；旧赏银的规则和余额保持不变。修为满后仍可积累，多出的留到下一境。</p><label for="realmCost">本境门槛（初版可调，不代表能力评分）</label><input id="realmCost" type="number" min="10" max="10000" step="1"><button id="realmSaveCost" type="button">保存门槛</button></details>
 <details><summary>已完成的突破</summary><div id="realmHistory"></div></details>`;
 document.body.append(panel);
 const entry=document.createElement('button');entry.id='realmEntry';entry.type='button';entry.className='realm-entry';entry.setAttribute('aria-haspopup','dialog');
 document.body.append(entry);
 const legacy=$('playerCard')?.firstElementChild;
 if(legacy){const detail=document.createElement('details'),summary=document.createElement('summary');summary.textContent='行动记录（原赏银统计）';detail.append(summary);legacy.before(detail);detail.append(legacy);}
 function open(){paint();populate();if(!panel.open)panel.showModal();$('realmClose').focus();}
 entry.onclick=open;$('realmClose').onclick=()=>panel.close();panel.addEventListener('close',()=>entry.focus());
 panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();}});
 const format=n=>Number(n.toFixed(1)).toLocaleString('zh-CN');
 function populate(){
  const select=$('realmTask'),prior=select.value;select.replaceChildren();
  const pending=allTasks().filter(({key,t})=>key.slice(0,10)>=todayStr()&&units(key,t).length&&!taskDone(key,t)&&!state.history.some(h=>h.origin===origin(key,t)));
  const empty=document.createElement('option');empty.value='';empty.textContent=pending.length?'选择一项尚未完成的任务':'今天及以后暂无待做任务';select.append(empty);
  for(const {key,t} of pending){const option=document.createElement('option');option.value=key;option.textContent=key.slice(0,10)+' · '+courseOf(t.course).name+' · '+t.text;select.append(option);}
  if(pending.some(x=>x.key===prior))select.value=prior;
  $('realmBind').disabled=!pending.length||!!fault;
 }
 function paint(){
  const v=Core.view(state);entry.textContent=v.name+' · '+v.phase;entry.setAttribute('aria-label','打开修行境界：'+v.name+'，'+v.phase);
  entry.classList.toggle('ready',v.stage<4&&v.fraction>=1);
  $('realmStage').textContent='第'+['一','二','三','四','五'][v.stage]+'境 · '+v.phase;
  $('realmName').textContent=v.name;$('realmMeaning').textContent=v.meaning;
  $('realmCriterion').placeholder=['例如：独立解释一个概念，并举一个例子','例如：比较两种解法，讲清适用条件','例如：在一道新题中独立运用所学','例如：完整讲清思路，并检查一个反例',''][v.stage];
  $('realmProgress').value=v.fraction;$('realmNumbers').textContent=v.stage===4?'累计修为 '+format(v.total):'本境修为 '+format(v.remaining)+' / '+v.need;
  $('realmSteps').replaceChildren(...Core.names.map((name,i)=>{const li=document.createElement('li');li.textContent=name;li.className=i<v.stage?'passed':i===v.stage?'current':'';if(i===v.stage)li.setAttribute('aria-current','step');return li;}));
  $('realmTrial').hidden=v.stage===4;$('realmNext').textContent=v.stage<4?'下一境 · '+Core.names[v.stage+1]:'';
  $('realmBound').hidden=!state.challenge;$('realmBindForm').hidden=!!state.challenge;
  if(state.challenge){
   $('realmTaskTitle').textContent=state.challenge.title;$('realmCriterionText').textContent=state.challenge.criterion;
   const complete=challengeComplete();$('realmTaskState').textContent=complete?(v.fraction>=1?'任务与修为均已就绪，确认实际成果后即可破境':'任务已完成，还需积累 '+format(Math.max(0,v.need-v.remaining))+' 修为；成果会保留'):'任务尚未完成；不会因为等待而掉级';
   if(!complete)$('realmConfirm').checked=false;
   $('realmConfirm').disabled=!complete;
   $('realmBreak').disabled=!!fault||v.fraction<1||!complete||!$('realmConfirm').checked;
   $('realmBreak').textContent=v.fraction<1?'修为尚未圆满':'突破 · '+Core.names[v.stage+1];
  }
  if(document.activeElement!==$('realmCost'))$('realmCost').value=v.need||'';
  $('realmCost').disabled=v.stage===4;$('realmSaveCost').disabled=v.stage===4||!!fault;
  $('realmHistory').replaceChildren(...state.history.map(h=>{const p=document.createElement('p');p.textContent=h.completedAt.slice(0,10)+' · '+Core.names[h.stage]+'：'+h.title;return p;}));
  if(!state.history.length)$('realmHistory').textContent='你的第一次突破将留在这里。';
  $('realmVisit').replaceChildren(...Core.regions.slice(0,v.stage+1).map((name,i)=>{const b=document.createElement('button');b.type='button';b.textContent='前往'+name;b.onclick=()=>{panel.close();window.PoxueWorld?.visitCamp?.(i);};return b;}));
  document.documentElement.dataset.realmStage=String(v.stage);
  if(fault)status('境界记录读取异常：'+fault+'。请先导出存档，原记录未覆盖。');
 }
 $('realmConfirm').onchange=paint;
 $('realmBindForm').onsubmit=e=>{
  e.preventDefault();const key=$('realmTask').value,found=allTasks().find(x=>x.key===key);
  if(!found){status('任务已变化，请重新选择。');populate();return;}
  try{change(s=>Core.bind(s,snapshot(key,found.t),$('realmCriterion').value,nowIso()));$('realmConfirm').checked=false;status('已约定。照常完成任务即可，不另加作业。');}
  catch(error){status(error.message);}
 };
 $('realmRebind').onclick=()=>{try{change(s=>{s.challenge=null;});$('realmConfirm').checked=false;populate();status('修为保留，重新选一项即可。');}catch(e){status(e.message);}};
 $('realmGoTask').onclick=()=>{
  const key=state.challenge?.key;if(!key)return;
  if(!tasksOf(key.slice(0,10)).some(x=>x.key===key)){status('这项任务已移除，可更换破境任务；既有修为保留。');return;}
  panel.close();window.PoxueWorld?.task(key);
 };
 $('realmSaveCost').onclick=()=>{try{const cost=Number($('realmCost').value);if(!Number.isInteger(cost)||cost<10||cost>10000)throw Error('门槛请输入10至10000的整数');change(s=>{if(s.stage>=4)throw Error('已抵达自在境');s.costs[s.stage]=cost;});status('门槛已保存，既有修为不变。');}catch(e){status(e.message);}};
 $('realmBreak').onclick=()=>{
  try{
   const v=change(s=>Core.breakthrough(s,challengeComplete(s.challenge),$('realmConfirm').checked,nowIso()));
   $('realmConfirm').checked=false;panel.close();
   const celebrate=()=>window.dispatchEvent(new CustomEvent('summit-play-realm-breakthrough',{detail:v}));
   if(location.hash!=='#home'&&window.PoxueWorld){window.addEventListener('hashchange',celebrate,{once:true});window.PoxueWorld.home();}
   else celebrate();
  }catch(e){status(e.message);}
 };
 const originalRender=render;render=function(...args){const result=originalRender(...args);paint();return result;};
 window.addEventListener('storage',e=>{if(e.key===storeKey){try{state=read();fault='';$('realmConfirm').checked=false;paint();window.dispatchEvent(new CustomEvent('summit-play-realm-change'));}catch(error){fault=error.message;paint();}}});
 window.PoxueRealm={view:()=>Core.view(state),open};
 paint();
})();
