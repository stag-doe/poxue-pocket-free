/* Everyday adaptations of the user's cultivation discussion, not religious ranks. */
(()=>{
 'use strict';
 const key=P+'practice-v1', $=id=>document.getElementById(id);
 const fresh=()=>({version:1,intention:'',parking:'',topic:'',question:'',next:'',note:'',records:[]});
 let state=fresh(),fault='',dirty=false,until=0,opener=null;
 function read(){const raw=localStorage.getItem(key),s=raw?JSON.parse(raw):fresh();window.PoxueSave.validatePractice(s);return s;}
 try{state=read();}catch(e){fault=e.message;}
 const dialog=document.createElement('dialog');dialog.id='practiceDialog';dialog.className='practice-dialog';dialog.setAttribute('aria-labelledby','practiceTitle');
 dialog.innerHTML=`<header><div><small>山中手札</small><h2 id="practiceTitle">问道与修心</h2></div><button type="button" id="practiceClose">收起</button></header>
 <nav aria-label="手札内容"><button type="button" data-page="explore" aria-pressed="true">问道 · 探索</button><button type="button" data-page="quiet" aria-pressed="false">收心 · 简事</button><button type="button" data-page="trace" aria-pressed="false">我的足迹</button></nav>
 <section id="practice-explore"><p id="practiceResume" hidden></p><details id="practiceEdit" open><summary>设定或调整探索方向</summary><p>沿着你的好奇心，弄明白一个问题。</p><label for="practiceTopic">想探索的主题</label><input id="practiceTopic" maxlength="160" placeholder="例如：怎样让任务更有趣">
 <label for="practiceQuestion">眼下最好奇的一个问题</label><input id="practiceQuestion" maxlength="500" placeholder="先留一个具体的问题就够了">
 <label for="practiceNext">准备怎么试一小步</label><input id="practiceNext" maxlength="500" placeholder="读一小段、做一个例子，或试一次实验">
 </details><label for="practiceNote">这次发现了什么，或者哪里还不明白</label><textarea id="practiceNote" maxlength="2000" rows="3"></textarea>
 <div class="practice-actions"><button type="button" id="practiceSave">保存手札</button><button type="button" id="practiceRecord">留下这次发现</button></div>
 <details><summary>暂时没有方向，看看提问方式</summary><p>它是什么？和我学过的什么有关？能不能找一个例子验证？</p><p>这里保存你的主题与发现。知识讲解还需要在学习聊天里进行。</p></details></section>
 <section id="practice-quiet" hidden><p>收心是发现走神后回来；简事是暂时少处理一点。</p>
 <label for="practiceIntention">现在只做这一件</label><input id="practiceIntention" maxlength="500" placeholder="例如：把这道题的已知条件写下来">
 <label for="practiceParking">冒出来的其他事，先放在这里</label><textarea id="practiceParking" maxlength="3000" rows="3" placeholder="记下就好，暂时不用处理"></textarea>
 <div class="practice-actions"><button type="button" id="practiceQuietSave">记下，先放一放</button><button type="button" id="practiceMinute">安坐一分钟</button><button type="button" id="practiceReturn">回到眼前任务</button></div>
 <p id="practiceTimer" role="status">坐舒服即可，不必清空念头。想停就停。</p>
 <details><summary>收心、简事与游戏境界有什么关系？</summary><p>这是从那次修道讨论中借来的日常练习。收心与简事可以随时练，不需要先升到某一境，也不评判你修得好不好。</p><p>游戏的见微、洞明、通玄、化境、自在是学习成长设定；不对应道教身份、内丹功法或真实神通。</p></details></section>
 <section id="practice-trace" hidden><p id="practiceCount"></p><div id="practiceRecords"></div><button type="button" id="practiceMore" hidden>再看一些</button><p>只记你愿意留下的发现。休息、间断和重新开始都不扣进度。</p></section>
 <p id="practiceStatus" role="status" aria-live="polite"></p>`;
 document.body.append(dialog);
 const entry=document.createElement('button');entry.type='button';entry.id='practiceEntry';entry.textContent='问道阁 · 探索与修心';entry.setAttribute('aria-haspopup','dialog');
 document.querySelector('.world-destinations')?.append(entry);
 const fields={intention:'practiceIntention',parking:'practiceParking',topic:'practiceTopic',question:'practiceQuestion',next:'practiceNext',note:'practiceNote'};
 function status(s){$('practiceStatus').textContent=s;}
 function fill(){for(const [k,id]of Object.entries(fields))$(id).value=state[k];dirty=false;}
 function save(kind){
  if(fault){status('手札读取异常，原记录已保留。请先导出完整存档。');return false;}
  try{
   const latest=read();
   // Avoid silently overwriting another tab's work while this form has edits.
   if(JSON.stringify(latest)!==JSON.stringify(state)){status('另一个窗口更新了手札。你输入的文字仍在这里，请先复制保留，再重新打开页面。');return false;}
   const next={...state};for(const [k,id]of Object.entries(fields))next[k]=$(id).value.trim();
   if(kind){
    const text=kind==='explore'?next.note:next.intention;
    if(!text){status(kind==='explore'?'写下一点发现或还没弄懂的地方，再留下足迹。':'先写下想做的一小步。');return false;}
    const last=next.records.at(-1);
    if(!last||last.text!==text||last.topic!==next.topic||last.kind!==kind){
     if(next.records.length>=1000){status('足迹已达1000条，请先导出完整存档。原记录不会被清掉。');return false;}
     next.records=[...next.records,{id:crypto.randomUUID(),kind,text,topic:next.topic,question:next.question,next:next.next,at:new Date().toISOString()}];
    }
   }
   window.PoxueSave.validatePractice(next);localStorage.setItem(key,JSON.stringify(next));state=next;dirty=false;window.dispatchEvent(new Event("summit-play-practice-change"));
   status(kind?'这次发现已留下。可以停在这里，也可以再走一步。':'已保存。下次回来可以接着写。');paintRecords();return true;
  }catch(e){status('没有保存成功，文字还在输入框里：'+e.message);return false;}
 }
 let visibleRecords=20;
 function paintRecords(){
  $('practiceCount').textContent=state.records.length?'留下了 '+state.records.length+' 次发现':'这里还空着，等你想留下一次发现时再写。';
  $('practiceRecords').replaceChildren(...state.records.slice(-visibleRecords).reverse().map(r=>{const a=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=new Date(r.at).toLocaleDateString('zh-CN')+(r.topic?' · '+r.topic:'');p.textContent=r.text;a.append(h,p);if(r.question||r.next){const d=document.createElement('details'),summary=document.createElement('summary'),context=document.createElement('p');summary.textContent='当时的问题与尝试';context.textContent=[r.question,r.next].filter(Boolean).join('\n');d.append(summary,context);a.append(d);}return a;}));
  $('practiceMore').hidden=state.records.length<=visibleRecords;
 }
 function page(name){for(const n of ['explore','quiet','trace'])$('practice-'+n).hidden=n!==name;dialog.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.page===name)));paintRecords();}
 function open(name='explore',source=entry){opener=source;if(!dirty){try{state=read();fault='';fill();}catch(e){fault=e.message;}}page(name);$('practiceEdit').open=!state.topic;status(fault?'手札读取异常，原记录已保留，请先导出完整存档。':'');if(!dialog.open)dialog.showModal();$('practiceClose').focus();}
 function close(){if(dirty&&!save())return;dialog.close();}
 entry.onclick=()=>open();$('practiceClose').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.addEventListener('close',()=>opener?.focus());
 for(const id of Object.values(fields))$(id).addEventListener('input',()=>{dirty=true;});
 dialog.querySelector('nav').onclick=e=>{if(e.target.dataset.page)page(e.target.dataset.page);};
 $('practiceSave').onclick=()=>save();$('practiceQuietSave').onclick=()=>save();$('practiceRecord').onclick=()=>save('explore');
 $('practiceMore').onclick=()=>{visibleRecords+=20;paintRecords();};
 $('practiceReturn').onclick=()=>{if(dirty&&!save())return;dialog.close();window.PoxueWorld?.today();};
 $('practiceMinute').onclick=()=>{if(until){until=0;$('practiceTimer').textContent='先停在这里，也可以。';$('practiceMinute').textContent='安坐一分钟';}else{until=Date.now()+60000;tick();}};
 function tick(){if(!until)return;const left=Math.max(0,Math.ceil((until-Date.now())/1000));$('practiceMinute').textContent='随时结束';$('practiceTimer').textContent=left?'还剩 '+left+' 秒。走神了，轻轻回来就好。':'这一分钟结束了。发现走神、回来一次就够了。';if(!left){until=0;$('practiceMinute').textContent='再坐一分钟';}}
 setInterval(tick,500);
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 window.addEventListener('storage',e=>{if(e.key===key&&!dirty){try{state=read();fill();paintRecords();}catch(err){fault=err.message;status('手札读取异常，原记录已保留。');}}});
 const quiet=document.createElement('button');quiet.type='button';quiet.textContent='先收心，再开始';quiet.className='practice-quiet-entry';quiet.onclick=()=>{if($('ritualRoom')?.open)$('ritualRoom').close();open('quiet',quiet);};$('ritualState')?.after(quiet);
 const prompts=['看见一个具体问题，把它说清楚。','解释条件如何连起来，不急着背结论。','比较两个例子，找出能复用的规律。','换一个情境，独立用一次所学。','能讲清思路，也能选择何时停下来。'];
 const hint=document.createElement('p');hint.id='realmPracticeHint';$('realmMeaning')?.after(hint);
 const paintHint=()=>{hint.textContent='这一境可以练：'+prompts[window.PoxueRealm?.view().stage||0];};paintHint();window.addEventListener('summit-play-realm-change',paintHint);
 fill();window.PoxuePractice={open,selectTask(taskKey){
  if(dirty||fault||!/^\d{4}-\d{2}-\d{2}-(?:u)?\d+$/.test(taskKey))return;
  try{const next={...read(),resumeTask:taskKey};PoxueSave.validatePractice(next);localStorage.setItem(key,JSON.stringify(next));state=next;window.dispatchEvent(new Event('summit-play-practice-change'));}catch{}
 }};
})();
