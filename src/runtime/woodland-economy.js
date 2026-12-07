/* UI/simulation adapter for SharedWoodlandEconomy. Called explicitly by lifecycle,
   conversations, schedule, world frame and rendering; never patches those entries. */
const economyPlansButton=document.createElement('button');
economyPlansButton.id='economyPlans';economyPlansButton.textContent='Today’s plans';
economyPlansButton.onclick=()=>showEconomyPlans();$('v5Dock').append(economyPlansButton);
const economyGatherButton=document.createElement('button');
economyGatherButton.id='economyGather';economyGatherButton.textContent='Gather supplies';
economyGatherButton.onclick=showSupplyGathering;$('v5Dock').append(economyGatherButton);

function economyRequestText(n){
 const r=state.economy.requests[n.id],q=SharedWoodlandEconomy.requestQuote(state,n);
 if(r.status==='delivered')return n.name+' is keeping your '+items[r.item].name.toLowerCase()+' for tomorrow: '+r.purpose+'.';
 return n.name+' wants '+r.amount+' '+items[r.item].name.toLowerCase()+' to '+r.purpose+'. '+
  (q?(q.barter?'Offers one '+items[q.barter].name.toLowerCase(): 'Offers '+q.honey+' honey portion'+(q.honey===1?'':'s')):'Has no spare payment yet; you can pursue another customer.')+
  ' · '+WORLD[n.location].short+(n.travelPlan?' (travelling)':'');
}
function showEconomyPlans(){
 if(state.dead)return;
 const e=state.economy;
 openModal('THE WOODLAND DAY · '+state.day,
  '<p>A small post runs on things cubs actually need. Deliveries stay reserved until the next morning, when you can see what they made possible.</p>'+
  '<p><b>Your honey:</b> '+state.honey+' portions. Honeycomb in your bag is food; portions are money you can also eat.</p>'+
  '<p><b>Local supply values:</b> '+['berry','stick','leaf','acorn','wood','freshfish'].map(id=>h(items[id].name)+' '+SharedWoodlandEconomy.marketPrice(state,id)).join(' · ')+'. Values rise when open requests exceed carried supply and ease when goods are abundant. Customers can only offer honey they own; buying their spare supplies funds later requests.</p>'+
  '<div class="v4OptionStack">'+state.npcs.map(n=>'<div class="v5DealReason"><b>'+h(n.name)+'</b><p>'+h(economyRequestText(n))+'</p><small>'+h(n.location===state.location?'Meet them nearby and ask about their request.':'Check the map to meet them.')+'</small></div>').join('')+'</div>'+
  '<p><b>Supply trips:</b> woodland berries / leaves / sticks / wood; riverside fish / clay / water. Walk to the source, then choose Gather supplies. Uses the same daily trips and recovering pools as treasure searches. The cart adds a trip; the shelf adds bag space; a canopy protects berries from rain.</p>'+
  '<p><b>Recent woodland news</b></p>'+e.entries.slice(0,8).map(x=>'<p>Day '+x.day+' · '+h(x.text)+'</p>').join('')+
  '<p>Help family, prepare stock, or follow a treasure clue. Requests remain pending; there is no penalty for taking another day.</p>',
  [{text:'BACK TO MY DAY',action:closeModal}]);
}
function showEconomyRequest(n,accepted=null){
 if(!prepareEconomyMeeting(n))return;
 const r=state.economy.requests[n.id],q=SharedWoodlandEconomy.requestQuote(state,n);
 openModal(n.name+' · A LITTLE PLAN','<p>'+h(economyRequestText(n))+'</p>'+
  '<p>In your bag: '+quantity(state.inv,r.item)+' / '+r.amount+' '+h(items[r.item].name)+'.</p>'+
  '<p>'+h(n.name)+' has '+n.honey+' honey portions available. An offer can be below the local value when a cub has little left. You can keep your goods or negotiate a different barter.</p>'+
  (accepted?'<p><b>'+h(n.name)+' accepts:</b> '+r.amount+' '+h(items[r.item].name)+' for '+(accepted.barter?'one '+h(items[accepted.barter].name):accepted.honey+' honey portions')+'.<br><b>You:</b> awaiting confirmation.</p>':'<p>Ask for an offer, then decide. Nothing moves until you confirm.</p>'),
  [...(q?[{text:accepted?'CONFIRM DELIVERY':'ASK FOR THIS OFFER',action:()=>{
   if(!accepted)return showEconomyRequest(n,q);
   if(!SharedWoodlandEconomy.settleRequest(state,n,accepted,{near:v5NearCub(n),capacity:capacity()})){
    notify('The goods, payment or distance changed. No delivery was made.');return showEconomyRequest(n);
   }
   v51Flight(r.item,state.playerPos,n.worldPos,1000);setPose('carry',1200);
   log(n.name+' received '+r.amount+' '+items[r.item].name+' to '+r.purpose+'.');
   state.trades++;v4CompleteStep('trade');
   say(n.id,'Thank you! Tomorrow I can '+r.purpose+'.');
   recordDayAdventure('helping '+n.name+' '+r.purpose);save();closeModal();tick();render();
  }}]:[]),{text:'KEEP MY SUPPLIES',secondary:true,action:closeModal}]);
}
function addEconomyConversation(n){
 const host=$('modalBody').querySelector('.v4OptionStack');if(!host)return;
 const r=state.economy.requests[n.id];if(!r)return;
 const b=document.createElement('button');b.className='v5Choice';b.id='householdRequest';
 b.textContent=r.status==='delivered'?'Ask about tomorrow’s plan':'Ask about today’s request';
 b.onclick=()=>showEconomyRequest(n);host.append(b);
 const shop=document.createElement('button');shop.className='v5Choice';shop.textContent='Buy useful supplies with honey';
 shop.onclick=()=>showEconomyShop(n);host.append(shop);
 const progress=state.economy.projects[n.id]||0;
 if(progress){const p=document.createElement('p');p.textContent=n.name+' has completed '+progress+' household plan'+(progress===1?'':'s')+' with your help.';host.prepend(p);}
 // Accepted requests from earlier saves keep a reachable delivery path. No new
 // legacy quests are generated; their original one-time friendship/reputation remains.
 for(const q of Object.values(state.v5Quests||{}).filter(q=>q?.accepted&&!q.done&&q.npc===n.id&&items[q.id])){
  const old=document.createElement('button');old.className='v5Choice';old.textContent='Deliver earlier promise: '+items[q.id].name;
  old.onclick=()=>{
   if(q.done||state.dead||!v5NearCub(n)||n.travelPlan||quantity(state.inv,q.id)<1)return notify('Bring that item and meet this cub in person.');
   add(state.inv,q.id,-1);add(n.inv,q.id,1);q.done=true;n.rel=clamp(n.rel+2,-6,10);state.rep+=2;
   log('Kept an earlier promise to '+n.name+': '+items[q.id].name+'.');save();closeModal();render();
  };host.append(old);
 }
}
function showEconomyShop(n,accepted=null){
 if(!prepareEconomyMeeting(n))return;
 const stock=Object.keys(n.inv).map(id=>SharedWoodlandEconomy.purchaseQuote(state,n,id)).filter(Boolean);
 openModal(n.name+' · SPARE SUPPLIES','<p>Your honey: '+state.honey+'. '+h(n.name)+' keeps sentimental and reserved goods. Supplies cost their local value plus one honey; your payment stays with this cub.</p>'+
  (accepted?'<p><b>'+h(n.name)+' accepts:</b> one '+h(items[accepted.item].name)+' for '+accepted.honey+' honey.<br><b>You:</b> awaiting confirmation.</p>':'<p>Pick a supply to hear the exact offer. You can leave without buying.</p>'),
  [...(accepted?[{text:'CONFIRM PURCHASE',action:()=>{
   if(!SharedWoodlandEconomy.settlePurchase(state,n,accepted,{near:v5NearCub(n),capacity:capacity()})){notify('Stock, price, payment or distance changed. Nothing moved.');return showEconomyShop(n);}
   state.trades++;v4CompleteStep('trade');
   v51Flight(accepted.item,n.worldPos,state.playerPos,1000);log('Bought '+items[accepted.item].name+' from '+n.name+' for '+accepted.honey+' honey.');closeModal();tick();save();render();
  }}]:stock.map(q=>({text:items[q.item].name+' · '+q.honey+' honey',action:()=>showEconomyShop(n,q)}))),{text:'LEAVE THE SUPPLIES',secondary:true,action:closeModal}]);
}
function prepareEconomyMeeting(n){
 if(state.dead||!v5NearCub(n)||n.travelPlan){notify(n.name+' is travelling or out of reach. Let them arrive first.');return false;}
 if(state.location==='post'&&(state.day<=state.closedUntil||!entry(n))){notify('The post is closed or this cub cannot use its current entry policy.');return false;}
 if(n.meetPlan){const other=state.npcs.find(c=>c.id===n.meetPlan.partner);v54CancelMeeting(n,other,'interrupted to speak with you');}
 return true;
}
function addEconomyMamaConversation(){
 const host=$('modalBody').querySelector('.v4OptionStack');if(!host)return;
 const water=document.createElement('button');water.id='familyWater';water.className='v5Choice';water.textContent='Drink clean water';
 water.onclick=()=>{if(state.dead||state.location!=='den'||!v5Within(563,242,170))return notify('Meet Mama in the den first.');closeModal();mamaAction('water');};host.append(water);
 const b=document.createElement('button');b.className='v5Choice';b.textContent='Talk about our little trading post';
 b.onclick=()=>openModal('MAMA · WHAT YOU BROUGHT HOME','<p>'+h(state.economy.entries.find(x=>x.text.includes('received')||x.text.includes('used your'))?.text||'Your post can help the family. Ask Fern and Pebble what they need, or check Today’s plans before setting out.')+'</p><p>'+h(state.economy.projects.fern>=2?'Fern’s keepsake pouch is lined and tied now. She can keep her treasures together.':state.economy.projects.fern?'Fern lined her pouch with the leaves you brought. She is looking for a ribbon to finish it.':'Useful little things can make someone’s tomorrow better. You can keep a treasure for yourself, too.')+'</p>',[{text:'BACK TO THE DEN',action:closeModal}]);host.append(b);
}
function supplySource(){
 const sources=state.location==='woods'?[[205,286,'grove',['berry','leaf']],[535,282,'logs',['stick','wood','acorn']]]:state.location==='river'?[[178,287,'stream',['freshfish','clay','water']]]:[];
 return sources.find(p=>Math.hypot(state.playerPos[0]-p[0],state.playerPos[1]-p[1])<125);
}
function showSupplyGathering(){
 const source=supplySource();if(!source||state.dead)return notify('Walk to the woodland bushes, fallen log, or riverside stones first.');
 openModal('GATHER WHAT YOU NEED','<p>Choose a useful supply. Each trip finds one item and costs '+zones[source[2]].cost+' energy. '+state.pool[source[2]]+' finds remain at this source. Treasure exploration remains available by clicking the scenery.</p>',
 [...source[3].map(id=>({text:'Gather '+items[id].name,action:()=>gatherEconomySupply(id,source[2])})),{text:'LEAVE IT GROWING',secondary:true,action:closeModal}]);
}
function gatherEconomySupply(id,zone){
 const source=supplySource();
 if(state.dead||!source||source[2]!==zone||!source[3].includes(id)||phase()===3||state.day<=state.closedUntil||state.foraged>=3+(state.upgrades.includes('cart')?1:0)||state.pool[zone]<=0||!canAct(zones[zone].cost)||count(state.inv)>=capacity())return notify('You cannot gather that now. Check daylight, energy, trips, and bag space.');
 closeModal();state.foraged++;state.zoneTrips[zone]++;state.pool[zone]--;state.totalFound++;add(state.inv,id,1);
 state.marketHistory[id]=(state.marketHistory[id]||0)+1;actionCost(zones[zone].cost);
 v51Flight(id,[source[0],source[1]],state.playerPos,900);setPose('carry',1200);
 log('You gathered '+items[id].name+' for your plans; '+state.pool[zone]+' finds remain.');
 recordDayAdventure('a supply trip for '+items[id].name.toLowerCase());v4CompleteStep('gather');tick();render();
}
function advanceHouseholds(){
 for(const text of SharedWoodlandEconomy.advanceEconomy(state)){
  log(text);state.mama.memories.unshift('D'+state.day+': '+text);
  if(text.includes('bring supper home')){state.needs.food=clamp(state.needs.food+8);log('Pebble shared his supper with the family. Breakfast starts with +8 food.');}
 }
}
function updateEconomyCub(n){
 const id=SharedWoodlandEconomy.harvestForCub(state,n);
 if(id){log(n.name+' gathered '+items[id].name+' at '+WORLD[n.location].short+'.');
  if(n.location===state.location){v51Flight(id,[n.worldPos[0]+25,n.worldPos[1]],n.worldPos,900);say(n.id,'One for my bag. Someone might need it.');}}
}
function renderEconomy(){
 economyGatherButton.hidden=!['woods','river'].includes(state.location)||state.dead;
 economyPlansButton.disabled=!!state.dead;
}
function placeWoodlandDialogue(n){
 const backdrop=$('modalBackdrop'),rect=world.getBoundingClientRect();
 const scale=Math.min(rect.width/768,rect.height/434);
 const x=rect.left+(rect.width-768*scale)/2+n.worldPos[0]*scale;
 const y=rect.top+(rect.height-434*scale)/2+n.worldPos[1]*scale;
 backdrop.style.justifyContent=window.innerWidth<=760?'center':x<window.innerWidth/2?'flex-end':'flex-start';
 backdrop.style.alignItems=window.innerWidth<=760&&y>window.innerHeight*.55?'flex-start':'flex-end';
}
function drawEconomyProjects(){
 if(mapOpen)return;
 const n=v5AtNPC(),r=n&&state.economy.requests[n.id];
 if(r?.status==='open'&&!n.travelPlan&&!dialogueBubble&&!paused){
  ctx.save();ctx.font='bold 12px Georgia';ctx.textAlign='center';
  const text=n.name+' is looking for '+r.amount+' '+items[r.item].name.toLowerCase();
  const width=ctx.measureText(text).width+20;ctx.fillStyle='#234636';ctx.fillRect(384-width/2,100,width,24);
  ctx.fillStyle='#fff2c5';ctx.fillText(text,384,117);ctx.restore();
 }
 if(state.location==='den'&&state.economy.projects.fern){
  rect(ctx,585,300,17,13,'#90724d');rect(ctx,588,298,11,3,'#c7be83');
  if(state.economy.projects.fern>=2)rect(ctx,592,299,3,15,'#b95c64');
 }
 if(state.location==='pebble'&&state.economy.projects.pebble){rect(ctx,477,224,15,7,'#d4b074');rect(ctx,489,221,5,12,'#b58a56');}
}
