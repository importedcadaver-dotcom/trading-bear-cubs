/* v5.3 — Autonomous physical encounters. Actual transfers and social results
   resolve only after both bears walk into the same scene and meet in person.
   In-progress intentions and pathing are part of the ordinary saved state. */
function v54ClearSegment(loc,from,to){
 const dx=to[0]-from[0],dy=to[1]-from[1],distance=Math.hypot(dx,dy);
 for(let i=0,n=Math.max(1,Math.ceil(distance/7));i<=n;i++){
   const t=i/n;
   if(SharedCollisionRules.isBlocked(loc,from[0]+dx*t,from[1]+dy*t))return false;
 }
 return true;
}
function v54GridPath(loc,from,target){
 const gap=14,x0=35,y0=137,maxX=50,maxY=19;
 const cell=p=>[Math.max(0,Math.min(maxX,Math.round((p[0]-x0)/gap))),
                 Math.max(0,Math.min(maxY,Math.round((p[1]-y0)/gap)))];
 const point=(x,y)=>[x0+x*gap,y0+y*gap];
 const key=(x,y)=>x+','+y;
 const [sx,sy]=cell(from),[tx,ty]=cell(target),source=key(sx,sy);
 const queue=[[sx,sy]],parents=new Map(),seen=new Set([source]);
 let found=null;
 for(let i=0;i<queue.length&&i<1100;i++){
   const [x,y]=queue[i],k=key(x,y),pt=point(x,y);
   if(Math.abs(x-tx)+Math.abs(y-ty)<2&&!SharedCollisionRules.isBlocked(loc,...pt)){found=k;break;}
   for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const a=x+dx,b=y+dy,z=key(a,b);
     if(a<0||b<0||a>maxX||b>maxY||seen.has(z)||SharedCollisionRules.isBlocked(loc,...point(a,b)))continue;
     seen.add(z);parents.set(z,k);queue.push([a,b]);
   }
 }
 if(!found)return null;
 const path=[];
 for(let k=found;k!==source;k=parents.get(k)){
   if(!k||path.length>1100)return null;
   const [x,y]=k.split(',').map(Number);
   path.push(point(x,y));
 }
 path.reverse();
 const simplified=[],points=[from,...path];
 let i=0;
 while(i<points.length-1){
   let end=points.length-1;
   while(end>i+1&&!v54ClearSegment(loc,points[i],points[end]))end--;
   simplified.push(points[end]);i=end;
 }
 if(!SharedCollisionRules.isBlocked(loc,...target)&&v54ClearSegment(loc,simplified.at(-1)||from,target)){
   simplified.push(target.slice());
 }
 return simplified;
}
const v54SimpleAdvance=v53AdvanceToward;
v53AdvanceToward=function(n,target,dT,speed=83){
 if(!n?.worldPos||!Array.isArray(target))return false;
 const loc=n.location;
 const goalChanged=!n.navGoal||n.navGoal.loc!==loc||
   Math.hypot(n.navGoal.xy[0]-target[0],n.navGoal.xy[1]-target[1])>10;
 if(goalChanged){n.navGoal={loc,xy:target.slice()};n.navSteps=[];}
 if(v54ClearSegment(loc,n.worldPos,target)&&!n.navSteps?.length){
   return v54SimpleAdvance(n,target,dT,speed);
 }
 if(!n.navSteps?.length){
   const steps=v54GridPath(loc,n.worldPos,target);
   if(!steps)return false;
   n.navSteps=steps;
 }
 while(n.navSteps.length&&Math.hypot(n.navSteps[0][0]-n.worldPos[0],n.navSteps[0][1]-n.worldPos[1])<3){
   n.navSteps.shift();
 }
 if(!n.navSteps.length)return Math.hypot(n.worldPos[0]-target[0],n.worldPos[1]-target[1])<16;
 const finished=v54SimpleAdvance(n,n.navSteps[0],dT,speed);
 if(finished)n.navSteps.shift();
 return n.navSteps.length===0 &&
  (Math.hypot(n.worldPos[0]-target[0],n.worldPos[1]-target[1])<16 ||
   SharedCollisionRules.isBlocked(loc,...target));
};
function v54Positions(a,b){
 const center=[(a.worldPos[0]+b.worldPos[0])/2,
               (a.worldPos[1]+b.worldPos[1])/2];
 const options=[center,[center[0],center[1]+54],[center[0],center[1]-54],
   [center[0]-60,center[1]],[center[0]+60,center[1]]];
 for(const p of options){
  const left=[clamp(p[0]-21,60,700),clamp(p[1],180,386)];
  const right=[clamp(p[0]+21,60,700),clamp(p[1],180,386)];
  if(!SharedCollisionRules.isBlocked(a.location,...left)&&!SharedCollisionRules.isBlocked(a.location,...right))return [left,right];
 }
 return null;
}
function v54StartMeeting(a,b,kind,data={}){
 if(!a||!b||a.id===b.id||a.location!==b.location||a.travelPlan||b.travelPlan||
    a.meetPlan||b.meetPlan)return false;
 const spots=v54Positions(a,b);if(!spots)return false;
 const common={kind,site:a.location,startedDay:state.day,stage:'approach',elapsed:0,
   give:data.give||null,take:data.take||null};
 a.meetPlan={...common,partner:b.id,role:'lead',target:spots[0]};
 b.meetPlan={...common,partner:a.id,role:'partner',target:spots[1]};
 a.physicalIntent=null;b.physicalIntent=null;
 a.activity=b.activity='walk';
 return true;
}
function v54CancelMeeting(a,b,why='interrupted'){
 const kind=a?.meetPlan?.kind||b?.meetPlan?.kind||'activity';
 if(a){a.meetPlan=null;if(!a.travelPlan)a.activity='browsing';}
 if(b){b.meetPlan=null;if(!b.travelPlan)b.activity='browsing';}
 if(a&&b)log(a.name+' and '+b.name+' had their '+kind+' '+why+' before finishing.');
}
function v54FinishMeeting(a,b,plan){
 if(plan.kind==='trade'){
   const x=plan.give,y=plan.take;
   const mouse=state.treasureHistory?.fernMouse;
   const mouseTrade=x==='fernMouse'&&a.id==='fern'&&b.id==='pebble'&&
     a.location==='post'&&mouse?.stage==='offered'&&mouse.currentOwner===a.id&&a.reservedInv?.[x]===1;
   if(!items[x]||!items[y]||x===y||!quantity(a.inv,x)||!quantity(b.inv,y)||
     (a.reservedInv?.[x]&&!mouseTrade)||b.reservedInv?.[y]||
     (x==='fernMouse'&&!mouseTrade)||y==='fernMouse'){
     v54CancelMeeting(a,b,'postponed when goods changed');return;
   }
   if(a.location==='post'&&(!entry(a)||!entry(b))){
     v54CancelMeeting(a,b,'blocked by trading-post permissions');return;
   }
   if(!quantity(a.inv,x)||!quantity(b.inv,y)){
     v54CancelMeeting(a,b,'postponed after paying the market fee');return;
   }
   if(!SharedInventoryRules.exchange(a.inv,b.inv,{[x]:1},{[y]:1})){
     v54CancelMeeting(a,b,'postponed when goods changed');return;
   }
   a.deals++;b.deals++;
   v51Flight(x,a.worldPos,b.worldPos,950);
   v51Flight(y,b.worldPos,a.worldPos,1080);
   log(a.name+' exchanged '+items[x].name+' with '+b.name+' for '+items[y].name+
       ' face-to-face at '+WORLD[a.location].name+'.');
   if(mouseTrade){
     delete a.reservedInv[x];
     b.reservedInv[x]=1;
     Object.assign(mouse,{stage:'traded',formerOwner:a.id,currentOwner:b.id,day:state.day});
     say(b.id,'I’ll keep your ribbon mouse safe, Fern.');
     log('Ribbon mouse trade: Fern passed her den keepsake to Pebble in exchange for '+items[y].name.toLowerCase()+'.');
     recordDayAdventure('Fern passing her ribbon mouse to Pebble');
     notify('Pebble now has Fern’s ribbon mouse. Ask Fern about it tomorrow.');
     if(npc().id===a.id&&wanted[x]){
       clearSelectionsOnly();
       tradeResult('Fern already traded the ribbon mouse to Pebble.',false);
     }
   }
 }else{
   const kind=plan.kind,delta=kind==='argue'?-1:1;
   a.relTo[b.id]=clamp((a.relTo[b.id]||0)+delta,-6,10);
   b.relTo[a.id]=clamp((b.relTo[a.id]||0)+delta,-6,10);
   if(kind==='share'){
     const gift=Object.keys(a.inv).find(id=>quantity(a.inv,id)>0&&!a.reservedInv?.[id]&&id!=='fernMouse');
     if(!gift){
       v54CancelMeeting(a,b,'declined');
       say(a.id,'I’m keeping what I brought with me today.');
       save();
       return;
     }
     add(a.inv,gift,-1);add(b.inv,gift,1);v51Flight(gift,a.worldPos,b.worldPos,1000);
   }else if(kind==='gather'&&count(a.inv)<12){
     const id=randomOf(['berry','stick','leaf','twig']);add(a.inv,id,1);
   }
   const energetic=kind==='nap'?6:(kind==='wrestle'?-8:-2);
   a.energy=clamp((a.energy||75)+energetic);
   b.energy=clamp((b.energy||75)+energetic);
   log(a.name+' and '+b.name+' finished '+kind+' together in '+WORLD[a.location].name+'.');
 }
 for(const [n,other] of [[a,b],[b,a]]){
   n.memory=Array.isArray(n.memory)?n.memory:[];
   n.memory.unshift('D'+state.day+': Finished '+plan.kind+' face-to-face with '+other.name+
     (plan.give==='fernMouse'?' (Fern’s ribbon mouse went to Pebble)':''));
   n.memory=n.memory.slice(0,16);
   n.meetPlan=null;n.activity='browsing';n.navSteps=[];n.navGoal=null;
 }
 save();
 render();
}
function v54FrameMeetings(dT){
 // Never let array order suppress the lead of a pair whose partner happens
 // to occur earlier in the NPC list (for example Pebble before Moss).
 for(const a of state.npcs){
  const plan=a.meetPlan;
  if(!plan||plan.role!=='lead')continue;
  const b=state.npcs.find(n=>n.id===plan.partner);
  if(!b||!b.meetPlan||b.meetPlan.partner!==a.id||
     a.location!==b.location||a.location!==plan.site||a.travelPlan||b.travelPlan){
    v54CancelMeeting(a,b);continue;
  }
  if(plan.stage==='approach'){
    const aa=v53AdvanceToward(a,plan.target,dT,73);
    const bb=v53AdvanceToward(b,b.meetPlan.target,dT,73);
    a.worldTarget=plan.target.slice();b.worldTarget=b.meetPlan.target.slice();
    if(aa&&bb){plan.stage='perform';b.meetPlan.stage='perform';plan.elapsed=0;
       a.activity=b.activity=plan.kind;}
  }else if(plan.stage==='perform'){
    plan.elapsed+=dT;b.meetPlan.elapsed=plan.elapsed;
    if(plan.elapsed>=(plan.kind==='wrestle'?2.5:1.5))v54FinishMeeting(a,b,plan);
  }
 }
 // Corrupt/partial old save data must not strand a partner forever.
 for(const n of state.npcs){
   if(n.meetPlan?.role!=='partner')continue;
   const lead=state.npcs.find(a=>a.id===n.meetPlan.partner);
   if(!lead||lead.meetPlan?.partner!==n.id||lead.meetPlan.role!=='lead'){
     n.meetPlan=null;n.activity='browsing';
   }
 }
}
function v53NpcFrame(dT){
 if(!state?.npcs)return;
 v54QueueMouseTrade(dT);
 v54FrameMeetings(dT);
 // Keep the old furniture loop from dragging a wrestler away mid-scene.
 const busy=state.npcs.filter(n=>n.meetPlan&&!n.travelPlan);
 const previous=busy.map(n=>n.activity);
 for(const n of busy)n.activity='walk';
 advanceScheduledActors(dT);
 advanceIdleActors(dT);
 state.npcs.forEach(updateEconomyCub);
 busy.forEach((n,i)=>{if(n.meetPlan)n.activity=previous[i];});
};

function v54MouseVisitsPost(id){
 const stage=state.treasureHistory?.fernMouse?.stage;
 return (id==='fern'&&(stage==='keeping'||stage==='offered'))||
   (id==='pebble'&&stage==='offered');
}
function v54MouseReply(n){
 const mouse=state.treasureHistory.fernMouse;
 if(n.id==='pebble')return 'I’m keeping Fern’s ribbon mouse safe.';
 if(mouse?.stage==='traded'){
   return state.day>mouse.day?'Pebble has my old ribbon mouse. He promised to tuck it beside him at night.':
     'Pebble has it now. I liked knowing he would take care of it.';
 }
 if(!mouse){
   add(n.inv,'fernMouse',1);
   n.reservedInv.fernMouse=1;
   state.treasureHistory.fernMouse={stage:'keeping',currentOwner:'fern',context:'Fern’s den keepsake'};
   if(phase()!==3)scheduleV3();
   log('Fern tucked her blue-ribbon mouse under her arm and planned a visit to the trading post.');
   save();
   return 'Mama used to tuck this mouse beside me. I’m keeping it close. Come see me at the post.';
 }
 if(n.location==='post'&&mouse.stage==='keeping'){
   Object.assign(mouse,{stage:'offered',wait:9});
   scheduleV3();
   log('Fern turned down an offer for her ribbon mouse. She wants to ask Pebble if he would keep it close at bedtime.');
   save();
   return 'No, I still remember Mama tucking it beside me. Maybe I’d trade with Pebble if he promised to keep it close.';
 }
 return 'I’m keeping it close until I can talk to Pebble about taking care of it.';
}
function v54QueueMouseTrade(dT){
 const mouse=state.treasureHistory?.fernMouse;
 if(mouse?.stage!=='offered'||phase()===3)return;
 const a=state.npcs.find(n=>n.id==='fern'),b=state.npcs.find(n=>n.id==='pebble');
 if(a.location!=='post'||b.location!=='post'||a.travelPlan||b.travelPlan||
    a.meetPlan||b.meetPlan||!quantity(a.inv,'fernMouse')||a.reservedInv.fernMouse!==1)return;
 mouse.wait=Math.max(0,(mouse.wait??9)-dT);
 if(mouse.wait>0)return;
 const payment=['shell','stone',...Object.keys(b.inv)].find(id=>
   id!=='fernMouse'&&quantity(b.inv,id)>0&&!b.reservedInv?.[id]);
 if(payment&&v54StartMeeting(a,b,'trade',{give:'fernMouse',take:payment})){
   mouse.wait=9;
   say(a.id,'Pebble, would you trade for my mouse if you promise to keep it close?');
   if(state.location==='post')notify('Fern is offering her ribbon mouse to Pebble.');
 }
}

const v54PriorConversation=v5OpenConversation;
v5OpenConversation=function(n){
 v54PriorConversation(n);
 if(n.id!=='fern'||!v5NearCub(n))return;
 const option=document.createElement('button');
 option.className='v5Choice';
 option.id='fernMouseStory';
 option.textContent='Ask Fern about her ribbon mouse';
 document.querySelector('#v5AskItem')?.after(option);
 option.onclick=()=>{
   if(!v5NearCub(n)||n.travelPlan?.stage==='between')return;
   const answer=v54MouseReply(n);
   say(n.id,answer);
   openModal('Fern’s ribbon mouse','<p>“'+h(answer)+'”</p>',[{text:'BACK',action:closeModal}]);
 };
};
function bumpSocial(){
 const pairs=[];
 for(const a of state.npcs)for(const b of state.npcs){
   if(a.id<b.id&&a.location===b.location&&!a.travelPlan&&!b.travelPlan&&
      !a.meetPlan&&!b.meetPlan)pairs.push([a,b]);
 }
 if(!pairs.length)return false;
 const [a,b]=randomOf(pairs);
 const kind=phase()===3?'nap':a.temper==='competitive'&&rng()<.4?'argue':
   randomOf(['wrestle','chat','play','share','gather']);
 return v54StartMeeting(a,b,kind);
};
function npcTrade(){
 const choices=[];
 for(const a of state.npcs)for(const b of state.npcs){
   if(a.id>=b.id||a.location!==b.location||a.travelPlan||b.travelPlan||
     a.meetPlan||b.meetPlan)continue;
   for(const x of Object.keys(a.inv).filter(id=>id!=='fernMouse'&&quantity(a.inv,id)>0&&!a.reservedInv?.[id])){
     for(const y of Object.keys(b.inv).filter(id=>id!=='fernMouse'&&quantity(b.inv,id)>0&&!b.reservedInv?.[id]&&id!==x)){
       const gainA=itemVal(a,y)-itemVal(a,x);
       const gainB=itemVal(b,x)-itemVal(b,y);
       if(gainA>=-1&&gainB>=-1&&gainA+gainB>=2){
         choices.push({a,b,x,y,score:gainA+gainB});
       }
     }
   }
 }
 if(!choices.length)return false;
 choices.sort((p,q)=>q.score-p.score);
 const selected=choices[Math.floor(rng()*Math.min(5,choices.length))];
 if(selected.a.location==='post'&&(!entry(selected.a)||!entry(selected.b)))return false;
 return v54StartMeeting(selected.a,selected.b,'trade',
   {give:selected.x,take:selected.y});
};
// Supplement real actor sprites with distinct physical activity cues.
// The actual bear moves to the encounter location before any effect appears.
function drawPhysicalEncounters(){

 if(!state||mapOpen)return;
 const mouse=state.treasureHistory?.fernMouse;
 if(mouse){
   const holder=state.npcs.find(n=>n.id===mouse.currentOwner);
   if(holder?.location===state.location&&holder.travelPlan?.stage!=='between'&&quantity(holder.inv,'fernMouse')){
     const [x,y]=holder.worldPos;
     ctx.drawImage(v51ItemCanvas('fernMouse'),x+12,y-17,26,26);
     if(mouse.stage==='traded'&&mouse.day===state.day&&state.location==='post'){
       ctx.save();ctx.font='bold 11px monospace';ctx.fillStyle='#fff3ce';
       ctx.fillText('Fern’s ribbon mouse',x+18,y+23);
       ctx.restore();
     }
   }
 }
 for(const a of state.npcs){
   const p=a.meetPlan;if(!p||p.stage!=='perform'||a.location!==state.location)continue;
   if(p.role!=='lead')continue;
   const b=state.npcs.find(n=>n.id===p.partner);
   if(!b||b.location!==state.location)continue;
   const x=(a.worldPos[0]+b.worldPos[0])/2,
         y=Math.min(a.worldPos[1],b.worldPos[1])-38;
   ctx.save();ctx.textAlign='center';ctx.font='bold 12px monospace';
   ctx.fillStyle=p.kind==='argue'?'#e69586':'#ffe9b9';
   const symbol={wrestle:'✦ RUMBLE!',play:'✦ PLAY!',chat:'♥ CHAT',share:'♡ SHARE',
      gather:'✦ GATHER',nap:'Z z z',argue:'! ARGUE',trade:'↔ TRADE'}[p.kind]||'✦';
   ctx.fillText(symbol,x,y+Math.sin(animationTime*8)*3);
   if(p.kind==='wrestle'||p.kind==='play'){
     ctx.strokeStyle='#f2ce8b';ctx.lineWidth=2;
     ctx.beginPath();ctx.arc(x,y+21,23+Math.sin(animationTime*5)*3,0,Math.PI*1.6);ctx.stroke();
   }
   ctx.restore();
 }
};
// Every debug hook is gated; production players never receive direct controls
// for manipulating other animals' relationships, inventories or schedules.
window.LittleTradingPost={...window.LittleTradingPost,
 npcTestMeeting:(aId,bId,kind,give=null,take=null)=>{
  if(!window.__LTP_TEST__)return false;
  const a=state.npcs.find(n=>n.id===aId),b=state.npcs.find(n=>n.id===bId);
  if(!['trade','wrestle','chat','play','share','gather','nap','argue'].includes(kind))return false;
  return v54StartMeeting(a,b,kind,{give,take});
 },
 npcTestBlocked:(loc,x,y)=>window.__LTP_TEST__?SharedCollisionRules.isBlocked(loc,x,y):null
};
