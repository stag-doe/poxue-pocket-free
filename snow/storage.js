/* Full portable save, strict allowlist, preview-first restore and recovery journal. */
(() => {
 'use strict';
 const FORMAT='summit-play-save',VERSION=1,JOURNAL='summit-play-restore-journal-v1',MAX=6*1024*1024;
 const seasonKey=/^summit-demo-s[1-9]\d*-(config|done|flags|log|focus|xinmo|unlocks|mute|health|userplan|voided|extrasubs|voidedsubs|weights|social|socialdef|example-week-minutes|realm-v1|practice-v1)$/;
 const shared=new Set(['summit-demo-season','summit-demo-archive','summit-demo-care-v2','summit-demo-photo-draft-v1','summit-demo-visual-mode']);
 const allowed=k=>seasonKey.test(k)||shared.has(k);
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const check=(yes,msg)=>{if(!yes)throw Error(msg);};
 const safeText=x=>typeof x==='string'&&x.length<=200000;
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x;
 const validSched=list=>Array.isArray(list)&&list.every(s=>obj(s)&&Number.isFinite(s.s)&&Number.isFinite(s.e)&&s.s>=0&&s.e>s.s&&s.e<=1440&&Number.isFinite(s.eff)&&s.eff>=0&&s.eff<=1);
 const entries=()=>Object.fromEntries(Object.keys(localStorage).filter(allowed).sort().map(k=>[k,localStorage.getItem(k)]));
 const snapshot=()=>({format:FORMAT,version:VERSION,createdAt:new Date().toISOString(),storage:entries()});
 function validatePractice(s){
  check(obj(s)&&s.version===1,'手札版本无效');
  for(const [k,limit]of Object.entries({intention:500,parking:3000,topic:160,question:500,next:500,note:2000}))check(typeof s[k]==='string'&&s[k].length<=limit,'手札字段无效：'+k);
  check(s.resumeTask===undefined||(typeof s.resumeTask==='string'&&/^\d{4}-\d{2}-\d{2}-(?:u)?\d+$/.test(s.resumeTask)),'接续任务无效');
  check(Array.isArray(s.records)&&s.records.length<=1000,'手札足迹无效');
  s.records.forEach(r=>check(obj(r)&&typeof r.id==='string'&&r.id.length<=80&&['explore','quiet'].includes(r.kind)&&typeof r.text==='string'&&r.text.length<=2000&&typeof r.topic==='string'&&r.topic.length<=160&&(r.question===undefined||(typeof r.question==='string'&&r.question.length<=500))&&(r.next===undefined||(typeof r.next==='string'&&r.next.length<=500))&&typeof r.at==='string'&&r.at.length<=40&&Number.isFinite(Date.parse(r.at)),'手札足迹内容无效'));
  check(new Set(s.records.map(r=>r.id)).size===s.records.length,'手札足迹标识重复');return true;
 }
 function validate(data){
  check(obj(data)&&data.format===FORMAT&&data.version===VERSION,'不是受支持的破雪登峰完整存档（版本须为1）。');
  check(obj(data.storage)&&JSON.stringify(data).length<=MAX,'存档内容无效或超过6MB。');
  const storage=data.storage;check(Object.keys(storage).length>0&&Object.keys(storage).length<=3000,'存档为空或条目过多。');
  for(const [key,raw] of Object.entries(storage)){
   check(allowed(key)&&typeof raw==='string','存档含不支持的字段：'+key);
   if(['summit-demo-visual-mode'].includes(key)){check(['classic','shanhe'].includes(raw),'界面风格无效');continue;}
   let value;try{value=JSON.parse(raw);}catch{throw Error('内容损坏：'+key);}
   if(key==='summit-demo-season'){check(Number.isSafeInteger(value)&&value>0&&value<1000000,'当前赛季编号无效');continue;}
   if(key.endsWith('-practice-v1')){validatePractice(value);
   }else if(key.endsWith('-realm-v1')){
    check(window.PoxueRealmCore,'缺少境界校验引擎，请重新打开完整软件');window.PoxueRealmCore.validate(value);
   }else if(key.endsWith('-config')){
    check(obj(value)&&safeText(value.title)&&['daily','exam'].includes(value.mode),'赛季设置无效');
    check(Array.isArray(value.dates)&&value.dates.length>0&&value.dates.length<=3660&&value.dates.every(date),'赛季日期无效');
    check(Array.isArray(value.courses)&&value.courses.length>0&&value.courses.length<=100,'分类无效');
    value.courses.forEach(c=>check(obj(c)&&/^[-\w]+$/.test(c.id)&&safeText(c.name)&&safeText(c.short)&&typeof c.color==='string'&&CSS.supports('color',c.color)&&!/["'<>;]/.test(c.color),'分类名称或颜色无效'));
    check(validSched(value.sched),'作息时段无效');
    if(value.schedByDate!==undefined)check(obj(value.schedByDate)&&Object.entries(value.schedByDate).every(([d,s])=>date(d)&&validSched(s)),'按日作息无效');
   }else if(key.endsWith('-focus')){
    check(obj(value)&&['pomo','free'].includes(value.mode)&&Array.isArray(value.sessions),'专注存档无效');
    check(value.active==null||(obj(value.active)&&Number.isFinite(value.active.start)&&['pomo','free'].includes(value.active.mode)),'计时器状态无效');
    check(value.sessions.every(s=>obj(s)&&Number.isFinite(s.start)&&typeof s.endIso==='string'&&Number.isFinite(s.mins)&&Number.isFinite(s.xiang)),'专注记录无效');
   }else if(key.endsWith('-unlocks')){check(obj(value)&&obj(value.owned),'奖励存档无效');}
   else if(key.endsWith('-mute')){check(typeof value==='boolean','静音设置无效');}
   else if(key.endsWith('-userplan')){
    check(obj(value),'任务存档无效');Object.entries(value).forEach(([d,tasks])=>{check(date(d)&&Array.isArray(tasks),'任务日期/列表无效');tasks.forEach(t=>check(obj(t)&&typeof t.text==='string'&&typeof t.course==='string'&&(t.subs===undefined||(Array.isArray(t.subs)&&t.subs.every(s=>typeof s==='string')))&&(t.parts===undefined||[1,2,3].includes(t.parts)||(typeof t.holidayId==='string'&&Number.isInteger(t.parts)&&t.parts>0&&t.parts<=48&&Number.isFinite(t.holidayHours)&&t.holidayHours>0)),'任务层级无效'));});
   }else if(key==='summit-demo-care-v2'){
    check(obj(value)&&Array.isArray(value.cards),'语料库无效');value.cards.forEach(c=>check(obj(c)&&typeof c.id==='string'&&typeof c.text==='string'&&['active','pending','hidden'].includes(c.status)&&['accept','stuck','rest','focus','progress'].includes(c.mode),'句子卡片无效'));
   }else if(key==='summit-demo-photo-draft-v1'){check(obj(value)&&Array.isArray(value.rows),'照片草稿无效');}
   else if(/-(log|xinmo|socialdef)$/.test(key)||key==='summit-demo-archive'){
    check(Array.isArray(value)&&value.every(obj),'列表存档无效：'+key);
    if(key==='summit-demo-archive')value.forEach(a=>check(Number.isInteger(a.season)&&a.season>0&&typeof a.title==='string'&&(a.range===undefined||typeof a.range==='string'),'历史赛季无效'));
    if(key.endsWith('-log'))value.forEach(e=>check(typeof e.id==='string'&&typeof e.type==='string'&&Number.isFinite(e.c)&&typeof e.at==='string','赏银账本无效'));
    if(key.endsWith('-xinmo'))value.forEach(e=>check(typeof e.what==='string'&&typeof e.how==='string'&&typeof e.at==='string','困难记录无效'));
    if(key.endsWith('-socialdef'))value.forEach(e=>check(typeof e.label==='string','历史自定义项无效'));
   }
   else if(key.endsWith('-extrasubs'))check(obj(value)&&Object.values(value).every(a=>Array.isArray(a)&&a.every(s=>typeof s==='string')),'附加小点无效');
   else check(obj(value),'数据结构无效：'+key);
  }
  const current=storage['summit-demo-season']||'1';check(storage['summit-demo-s'+current+'-config'],'缺少当前赛季设置，不能恢复。');
  const parsed=JSON.parse(storage['summit-demo-s'+current+'-config']);
  return {season:current,title:parsed.title,dates:parsed.dates,fields:Object.keys(storage).length,cards:storage['summit-demo-care-v2']?JSON.parse(storage['summit-demo-care-v2']).cards.length:0};
 }
 function replace(storage){
  for(const [k,v] of Object.entries(storage))localStorage.setItem(k,v);
  for(const k of Object.keys(localStorage).filter(allowed))if(!Object.hasOwn(storage,k))localStorage.removeItem(k);
 }
 let recoveryMessage='';
 try{
  const record=JSON.parse(localStorage.getItem(JOURNAL)||'null');
  if(record?.phase==='pending'){
   check(obj(record.before)&&obj(record.before.storage)&&Object.keys(record.before.storage).every(allowed),'回退记录损坏');
   replace(record.before.storage);record.phase='recovered';localStorage.setItem(JOURNAL,JSON.stringify(record));recoveryMessage='检测到上次恢复未完成，已自动回到恢复前的存档。';
  }
 }catch{recoveryMessage='自动回退未完成。先导出当前存档和回退副本，不要继续打卡；请保留页面后联系排查。';}
 function restore(data){
  validate(data);
  const before=snapshot();const record={phase:'pending',before,at:new Date().toISOString()};
  // If preserving the previous save fails, no task key is changed.
  localStorage.setItem(JOURNAL,JSON.stringify(record));
  try{replace(data.storage);record.phase='committed';localStorage.setItem(JOURNAL,JSON.stringify(record));}
  catch(error){
   try{replace(before.storage);record.phase='recovered';localStorage.setItem(JOURNAL,JSON.stringify(record));}catch{throw Error('写入及回退未完成，请导出回退副本后停止操作。');}
   throw Error('恢复未写入完成，已回退原存档。可能是浏览器空间不足。');
  }
 }
 function download(data,label){
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='破雪登峰-'+label+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
 }
 window.PoxueSave={snapshot,validate,restore,validatePractice};
 document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);let pending=null,prior=null;
  const panel=document.createElement('div');panel.id='saveOverlay';panel.className='overlay';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','saveTitle');
  panel.innerHTML='<div class="qcard px-panel" style="max-width:720px"><div class="px-top"><h2 id="saveTitle">存档与迁移</h2><button id="saveClose">收起</button></div><p>任务、历史赛季、专注、赏银、皮肤、句子及其偏好，一起带走。</p><p class="px-note">数据存在当前浏览器中，不会自动跨浏览器同步。导出文件含个人记录，请只保存在自己信任的位置。</p><p id="saveLocation" class="px-note"></p><div class="px-actions"><button class="primary" id="saveExport">导出完整存档</button><button id="savePick">选择存档文件</button><input id="saveFile" type="file" accept=".json,application/json" hidden></div><section id="savePreview" hidden><h3>恢复前核对</h3><p id="saveDetails"></p><p class="px-note">恢复将替换此浏览器的任务与偏好（不是合并）；文件中未包含的当前任务也会被移出当前存档。恢复前副本会保留在本机，但清除浏览器数据也会清掉它，建议先导出。</p><label><input type="checkbox" id="saveConfirm"> 我已关闭其他打开本系统的标签页，并同意替换当前存档</label><div class="px-actions"><button id="saveApply" class="primary" disabled>确认恢复并重新打开</button><button id="saveCancel">取消</button></div></section><details><summary>上次恢复前的副本</summary><p class="px-note">用于取回恢复前的数据；导出后可按普通存档重新导入。</p><button id="saveRollback">导出恢复前副本</button></details><p id="saveStatus" role="status" class="px-msg"></p></div>';
  document.body.append(panel);
  const open=()=>{prior=document.activeElement;panel.classList.add('show');$('saveLocation').textContent='当前数据空间：'+(location.protocol==='file:'?'直接打开的本地文件（与网页地址独立）':location.origin);$('saveRollback').disabled=!localStorage.getItem(JOURNAL);$('saveClose').focus();};
  const close=()=>{panel.classList.remove('show');prior?.focus();};
  for(const place of [document.querySelector('footer'),document.querySelector('#cfgOverlay .qcard')]){
   const b=document.createElement('button');b.className='gbtn';b.type='button';b.textContent='存档与迁移';b.style.margin='12px';b.onclick=()=>{if(place.closest('#cfgOverlay'))$('cfgOverlay').classList.remove('show');open();};place.append(b);
  }
  const status=(message,error=false)=>{$('saveStatus').textContent=message;$('saveStatus').classList.toggle('px-error',error);};
  $('saveClose').onclick=close;$('savePick').onclick=()=>{$('saveFile').value='';$('saveFile').click();};
  $('saveExport').onclick=()=>{try{saveAll();const data=snapshot();check(data.storage[P+'config'],'请先完成首次设置，再导出完整存档。');download(data,'完整存档');status('已发起下载，请确认浏览器中的文件已保存。');}catch(e){status(e.message||'导出失败，请勿关闭页面或清除浏览器数据。',true);}};
  $('saveFile').onchange=async()=>{
   pending=null;$('savePreview').hidden=true;$('saveConfirm').checked=false;$('saveApply').disabled=true;
   try{const file=$('saveFile').files[0];if(!file)return;check(file.size<=MAX,'文件超过6MB。');const data=JSON.parse(await file.text());const info=validate(data);pending=data;$('saveDetails').textContent='第'+info.season+'季：'+info.title+'；'+info.dates[0]+' 至 '+info.dates.at(-1)+'；'+info.fields+'项数据，'+info.cards+'张句子卡。';$('savePreview').hidden=false;status('校验通过，尚未修改当前存档。');}catch(e){status(e.message||'无法读取这个文件。',true);}
  };
  $('saveConfirm').onchange=()=>{$('saveApply').disabled=!$('saveConfirm').checked;};
  $('saveCancel').onclick=()=>{pending=null;$('savePreview').hidden=true;status('已取消，当前存档未改变。');};
  $('saveApply').onclick=()=>{
   if(!pending||!$('saveConfirm').checked)return;
   if(focus.active){status('正在专注计时，请先收功或停止计时，再恢复。',true);return;}
   try{saveAll();restore(pending);location.reload();}catch(e){status(e.message,true);$('saveRollback').disabled=!localStorage.getItem(JOURNAL);}
  };
  $('saveRollback').onclick=()=>{try{const r=JSON.parse(localStorage.getItem(JOURNAL));check(r?.before?.format===FORMAT,'没有可用副本。');download(r.before,'恢复前副本');status('已发起副本下载。');}catch(e){status(e.message,true);}};
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}if(e.key==='Tab'){const nodes=[...panel.querySelectorAll('button,input,summary')].filter(n=>!n.disabled&&n.getClientRects().length);const first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  if(recoveryMessage){open();status(recoveryMessage,true);}
 });
})();
