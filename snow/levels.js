/* Pure progression rules. No clock, DOM, storage or changes to the silver ledger. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.PoxueRealmCore=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const names=['见微','洞明','通玄','化境','自在'];
  const meanings=['看见细节','看懂整体','贯通规律','融会于行','运用自如'];
  const regions=['雪麓','霜林','云脊','天台','峰顶'];
  const costs=[100,180,280,400];
  const round=n=>Math.round(n*1e6)/1e6;
  const finite=(n,min=0,max=1e9)=>Number.isFinite(n)&&n>=min&&n<=max;
  const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const safeKey=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}-(?:u)?\d+$/.test(x);
  const text=x=>typeof x==='string'&&x.length<=2000;
  const assert=(value,message)=>{if(!value)throw Error(message);};
  const fresh=()=>({version:1,stage:0,points:0,spent:0,costs:[...costs],tasks:{},challenge:null,history:[]});
  function validate(s){
    assert(obj(s)&&s.version===1,'境界存档版本无效');
    assert(Number.isInteger(s.stage)&&s.stage>=0&&s.stage<5,'境界等级无效');
    assert(finite(s.points)&&finite(s.spent)&&s.spent<=s.points+1e-5,'修为数据无效');
    assert(Array.isArray(s.costs)&&s.costs.length===4&&s.costs.every(n=>finite(n,10,10000)),'破境门槛无效');
    assert(obj(s.tasks)&&Object.keys(s.tasks).length<=20000,'任务修为记录无效');
    Object.entries(s.tasks).forEach(([k,r])=>{
      assert(safeKey(k)&&obj(r)&&finite(r.budget,1,1000)&&finite(r.cap,0,r.budget)&&finite(r.earned,0,r.cap+1e-5)&&finite(r.peak,0,1)&&finite(r.factor,0,1e9)&&typeof r.shape==='string'&&r.shape.length<=50000,'单项修为数据无效');
    });
    const sum=Object.values(s.tasks).reduce((n,r)=>n+r.earned,0);
    assert(Math.abs(sum-s.points)<.001,'修为总额与明细不符');
    const validChallenge=c=>obj(c)&&safeKey(c.key)&&safeKey(c.origin)&&text(c.title)&&text(c.criterion)&&c.criterion.trim().length>0&&Array.isArray(c.units)&&c.units.length>0&&c.units.length<=5000&&c.units.every(u=>typeof u==='string'&&u.startsWith(c.key))&&text(c.at);
    assert(s.challenge===null||validChallenge(s.challenge),'破境任务无效');
    assert(Array.isArray(s.history)&&s.history.length===s.stage,'破境记录与等级不符');
    s.history.forEach((h,i)=>assert(validChallenge(h)&&h.stage===i+1&&finite(h.cost,10,10000)&&text(h.completedAt),'破境历史无效'));
    assert(new Set(s.history.map(h=>h.origin)).size===s.history.length,'同一任务不能重复破境');
    assert(Math.abs(s.history.reduce((n,h)=>n+h.cost,0)-s.spent)<.001,'消耗修为与历史不符');
    return true;
  }
  function prepare(s,item){
    assert(safeKey(item.origin)&&finite(item.ratio,0,1)&&typeof item.shape==='string'&&item.shape.length<=50000,'任务快照无效');
    let r=s.tasks[item.origin];
    if(!r){
      const budget=Math.min(1000,Math.max(1,10*(Number(item.weight)||1)));
      r=s.tasks[item.origin]={budget,cap:round(budget*(1-item.ratio)),earned:0,peak:item.ratio,factor:budget,shape:item.shape};
    }else if(r.shape!==item.shape){
      // Structural edits do not earn points. Divide only the remaining budget.
      r.peak=item.ratio;
      r.factor=item.ratio<1?(r.cap-r.earned)/(1-item.ratio):0;
      r.shape=item.shape;
    }
    return r;
  }
  function advance(s,before,after){
    const r=prepare(s,before);
    assert(before.origin===after.origin&&finite(after.ratio,0,1),'任务推进无效');
    if(before.shape!==after.shape){prepare(s,after);return 0;}
    const earned=round(Math.min(r.cap-r.earned,Math.max(0,after.ratio-r.peak)*r.factor));
    r.peak=Math.max(r.peak,after.ratio);
    r.earned=round(r.earned+earned);s.points=round(s.points+earned);
    return earned;
  }
  function bind(s,item,criterion,at){
    assert(s.stage<4,'已抵达自在境');
    assert(item.ratio<1,'请选择尚未完成的任务，提前约定成果');
    assert(!s.history.some(h=>h.origin===item.origin),'这项成果已经用于破境');
    assert(text(criterion)&&criterion.trim(),'请写下这次完成的标准');
    s.challenge={key:item.key,origin:item.origin,title:item.title,criterion:criterion.trim(),units:[...item.units],at};
  }
  function breakthrough(s,completed,confirmed,at){
    assert(s.stage<4,'已抵达自在境');
    assert(s.challenge,'请先选择破境任务');
    assert(s.points-s.spent+1e-5>=s.costs[s.stage],'修为尚未圆满');
    assert(completed,'破境任务尚未完成，或原任务已被移除');
    assert(confirmed===true,'请先确认达到了约定的成果标准');
    assert(!s.history.some(h=>h.origin===s.challenge.origin),'这项成果已经用于破境');
    const cost=s.costs[s.stage];
    s.history.push({...s.challenge,stage:s.stage+1,cost,completedAt:at});
    s.spent=round(s.spent+cost);s.stage++;s.challenge=null;
    return view(s);
  }
  function view(s){
    const remaining=round(s.points-s.spent),need=s.stage<4?s.costs[s.stage]:0;
    const fraction=need?Math.min(1,remaining/need):1;
    return {stage:s.stage,name:names[s.stage],region:regions[s.stage],meaning:meanings[s.stage],total:s.points,remaining,need,fraction,
      phase:s.stage===4?'已抵达':fraction>=1?'圆满':fraction>=2/3?'后期':fraction>=1/3?'中期':'初期',
      position:s.stage===4?1:(s.stage+.84*fraction)/4};
  }
  return {names,meanings,regions,costs,fresh,validate,prepare,advance,bind,breakthrough,view};
});
