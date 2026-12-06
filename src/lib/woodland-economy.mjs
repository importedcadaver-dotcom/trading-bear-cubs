/* Daily household economy. No DOM, timers, randomness, or hidden currency grants. */
export const householdPlans = {
  fern: [ ['leaf',2,'line a little keepsake pouch'], ['ribbon',1,'tie her keepsake pouch'], ['berry',2,'pack a picnic for her littermates'] ],
  pebble: [ ['stick',2,'carve a lucky fish for his hollow'], ['freshfish',1,'bring supper home'], ['leaf',2,'line his treasure hiding place'] ],
  juniper: [ ['stick',2,'repair her miniature bridge'], ['wood',1,'strengthen the bridge'], ['rope',1,'tie a new railing'] ],
  waffle: [ ['berry',2,'share snacks at the playground'], ['stick',1,'make a pretend fishing pole'] ],
  sprout: [ ['acorn',2,'make hats for her beetle village'], ['leaf',2,'roof the beetle houses'] ],
  moss: [ ['wood',1,'repair his sales table'], ['berry',2,'feed his visitors'] ],
};
const goods = {berry:1,stick:1,leaf:1,acorn:1,wood:2,freshfish:2,rope:2,ribbon:2};
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const qty=(inv,id)=>inv[id]||0;
const adjust=(inv,id,n)=>{inv[id]=qty(inv,id)+n;if(!inv[id])delete inv[id];};
function note(s,text){s.economy.entries.unshift({day:s.day,text});s.economy.entries=s.economy.entries.slice(0,60);}
function request(s,n,index){const p=householdPlans[n.id][index%householdPlans[n.id].length];return {key:n.id+':'+index,npc:n.id,index,item:p[0],amount:p[1],purpose:p[2],created:s.day,status:'open'};}
export function ensureEconomy(s){
  if(![s.honey,...s.npcs.map(n=>n.honey)].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000))throw Error('Invalid honey balance.');
  if(s.economy===undefined)s.economy={version:1,day:s.day,requests:{},projects:{},entries:[],harvest:{},sales:0};
  const e=s.economy;
  if(!record(e)||e.version!==1||!Number.isSafeInteger(e.day)||e.day<1||e.day>s.day||!record(e.requests)||!record(e.projects)||!Array.isArray(e.entries)||!record(e.harvest)||!Number.isSafeInteger(e.sales)||e.sales<0)throw Error('Invalid woodland economy save.');
  if(e.entries.length>60||e.entries.some(x=>!x||!Number.isSafeInteger(x.day)||x.day<1||x.day>s.day||typeof x.text!=='string'||x.text.length>500))throw Error('Invalid woodland news.');
  if(Object.values(e.harvest).some(day=>!Number.isSafeInteger(day)||day<1||day>s.day))throw Error('Invalid gathering day.');
  for(const n of s.npcs){
    if(!householdPlans[n.id])continue;
    if(e.requests[n.id]===undefined)e.requests[n.id]=request(s,n,0);
    const r=e.requests[n.id];if(!record(r))throw Error('Invalid household request.');
    const p=householdPlans[n.id][r.index%householdPlans[n.id].length];
    if(!Number.isSafeInteger(r.index)||r.index<0||r.index>1000000||!p||r.key!==n.id+':'+r.index||r.npc!==n.id||r.item!==p[0]||r.amount!==p[1]||!['open','delivered','used'].includes(r.status)||!Number.isSafeInteger(r.created)||r.created<1||r.created>s.day)throw Error('Invalid household request.');
    r.purpose=p[2];
    if(r.status!=='open'&&(!Number.isSafeInteger(r.delivered)||r.delivered>s.day))throw Error('Invalid delivery day.');
    if(e.projects[n.id]!==undefined&&(!Number.isSafeInteger(e.projects[n.id])||e.projects[n.id]<0))throw Error('Invalid household project.');
  }
  return e;
}
export function marketPrice(s,id){
  if(!goods[id])return null;
  const supply=s.npcs.reduce((a,n)=>a+qty(n.inv,id),qty(s.inv,id));
  const demand=Object.values(s.economy.requests).filter(r=>r.item===id&&r.status==='open').reduce((a,r)=>a+r.amount,0);
  return Math.max(1,Math.min(3,goods[id]+(demand> supply?1:0)-(supply> demand+5?1:0)));
}
export function demandBonus(s,n,id){const r=s.economy?.requests[n.id];return r?.status==='open'&&r.item===id?4:0;}
export function requestQuote(s,n){
  const r=s.economy.requests[n.id];if(!r||r.status!=='open')return null;
  const honey=Math.min(n.honey||0,marketPrice(s,r.item)*r.amount);
  if(honey>0)return {key:r.key,item:r.item,amount:r.amount,honey,barter:null};
  const barter=Object.keys(n.inv).sort().find(id=>qty(n.inv,id)>0&&id!==r.item&&id!==n.love&&id!==n.sentimental&&!n.reservedInv?.[id]&&goods[id]);
  return barter?{key:r.key,item:r.item,amount:r.amount,honey:0,barter}:null;
}
export function settleRequest(s,n,accepted,{near=false,capacity=24}={}){
  if(s.dead||!near||n.location!==s.location||n.travelPlan||n.meetPlan)return false;
  const current=requestQuote(s,n);
  if(!current||JSON.stringify(current)!==JSON.stringify(accepted))return false;
  const r=s.economy.requests[n.id];
  if(qty(s.inv,r.item)<r.amount||n.reservedInv?.[r.item]||Object.values(s.inv).reduce((a,b)=>a+b,0)-r.amount+(current.barter?1:0)>capacity)return false;
  if(current.honey>(n.honey||0)||current.barter&&(qty(n.inv,current.barter)<1||n.reservedInv?.[current.barter]))return false;
  adjust(s.inv,r.item,-r.amount);adjust(n.inv,r.item,r.amount);
  n.honey-=current.honey;s.honey+=current.honey;
  if(current.barter){adjust(n.inv,current.barter,-1);adjust(s.inv,current.barter,1);}
  n.reservedInv[r.item]=(n.reservedInv[r.item]||0)+r.amount;
  r.status='delivered';r.delivered=s.day;r.fromPlayer=true;s.economy.sales++;n.rel=Math.min(10,(n.rel||0)+1);
  note(s,n.name+' received '+r.amount+' '+r.item+' to '+r.purpose+'. Payment: '+(current.barter?current.barter:current.honey+' honey')+'.');
  return true;
}
export function purchaseQuote(s,n,id){
  const price=marketPrice(s,id);
  if(price===null||qty(n.inv,id)<1||n.reservedInv?.[id]||id===n.love||id===n.sentimental)return null;
  return {npc:n.id,item:id,honey:price+1};
}
export function settlePurchase(s,n,accepted,{near=false,capacity=24}={}){
  if(!accepted||s.dead||!near||n.location!==s.location||n.travelPlan||n.meetPlan)return false;
  const current=purchaseQuote(s,n,accepted.item);
  if(!current||JSON.stringify(current)!==JSON.stringify(accepted)||s.honey<current.honey||Object.values(s.inv).reduce((a,b)=>a+b,0)>=capacity)return false;
  adjust(n.inv,current.item,-1);adjust(s.inv,current.item,1);s.honey-=current.honey;n.honey+=current.honey;
  note(s,'You bought '+current.item+' from '+n.name+' for '+current.honey+' honey. Their next request can use that payment.');return true;
}
export function advanceEconomy(s){
  const e=ensureEconomy(s);if(e.day===s.day)return [];
  const outcomes=[];
  for(const n of s.npcs){
    const r=e.requests[n.id];if(!r)continue;
    if(r.status==='open'&&qty(n.inv,r.item)>=r.amount&&!n.reservedInv?.[r.item]){
      n.reservedInv[r.item]=r.amount;r.status='delivered';r.delivered=s.day-1;r.fromPlayer=false;
    }
    if(r.status==='delivered'&&r.delivered<s.day&&qty(n.inv,r.item)>=r.amount&&n.reservedInv?.[r.item]===r.amount){
      delete n.reservedInv[r.item];
      adjust(n.inv,r.item,-r.amount);r.status='used';r.used=s.day;
      e.projects[n.id]=(e.projects[n.id]||0)+1;
      const text=n.name+' used '+(r.fromPlayer?'your ':'their own ')+r.item+' to '+r.purpose+'.';outcomes.push(text);note(s,text);
      n.memory=Array.isArray(n.memory)?n.memory:[];n.memory.unshift('D'+s.day+': '+text);n.memory=n.memory.slice(0,16);
    }
    if(r.status==='used')e.requests[n.id]=request(s,n,r.index+1);
  }
  e.day=s.day;return outcomes;
}
export function harvestForCub(s,n){
  const e=s.economy;if(!e||n.travelPlan||n.meetPlan||e.harvest[n.id]===s.day)return null;
  const id=n.location==='woods'?(n.id==='juniper'?'stick':'leaf'):n.location==='river'?'freshfish':null;
  if(!id||qty(n.inv,id)>=3||Object.values(n.inv).reduce((a,b)=>a+b,0)>=16)return null;
  adjust(n.inv,id,1);e.harvest[n.id]=s.day;note(s,n.name+' gathered one '+id+' at '+n.location+'.');return id;
}
