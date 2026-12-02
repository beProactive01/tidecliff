// Run inside a disposable, started release page. walk mode drives the player controller
// through the actual collision world. The quick mode checks interaction routing in isolation.
export function playVoyage({recipes,pieces,ending,hostile=false,walk=false}){
 const a=window.__app,g=a.expedition,s=g.state,p=a.player,I=a.input,b=g.book,art=g.art;
 const nav=walk?window.campaignNavigator(a):null;
 const log=[],fault=(msg)=>{throw Error(msg+' [after '+log.slice(-3).join(', ')+']');};
 a.engine.stop();
 function close(){if(b.tab)b.close(false);I.pressed.clear();}
 function approach(site){
  close();art.update(0,s,p);if(nav)nav.travel(site,()=>g.nearestPoint()?.id===site.id);else g.move(site.x+.05,site.z+.12);p.pitch=-.2;
 }
 function action(site){
  approach(site);const near=g.nearestPoint();
  if(near?.id!==site.id)fault(site.id+' unreachable, nearest '+near?.id);
  const duration=g.collectionTime(near);
  if(duration)I.keys.add('KeyE');
  I.pressed.add('KeyE');g.before(.01);I.pressed.clear();
  if(duration){
   for(let t=.01;t<=duration;t+=.04)g.before(.04);
   I.keys.delete('KeyE');
  }
 }
 function sailToHarbor(){
  const step=1/15;
  for(let tick=0;s.passage&&tick<2400;tick++){
   const trip=s.passage,next=g.ferry.next;
   if(g.nearestPoint()?.id==='ferry-land'){
    I.pressed.add('KeyE');g.before(step);I.pressed.clear();
    break;
   }
   const bearing=Math.atan2(next.x-trip.x,next.z-trip.z);
   const delta=Math.atan2(Math.sin(bearing-trip.yaw),Math.cos(bearing-trip.yaw));
   I.keys.clear();
   if(Math.abs(delta)>.035)I.keys.add(delta>0?'KeyA':'KeyD');
   if(Math.abs(delta)<.24)I.keys.add('KeyW');
   p.update(step);
  }
  I.keys.clear();
  if(s.passage||!s.has('harbor')){
   const trip=s.passage;
   fault('ferry failed to reach harbor '+JSON.stringify(trip&&{x:trip.x,z:trip.z,leg:trip.leg,next:g.ferry.next}));
  }
 }
 function stock(key,n){
  if((s.bag[key]||0)>=n)return;
  const r=recipes.find(r=>r.out===key&&!['R23','R31','R40'].includes(r.id)&&(!r.cost.iron_ore||s.enough(r.cost)));
  if(!r){
   const suppliers=art.points.filter(p=>p.kind==='gather'&&p.gift[key]&&(s.has('launch')||p.id.startsWith('first-')||p.id.startsWith('port-')));
   if(!suppliers.length)fault('no source for '+key);
   let count=0;
   while((s.bag[key]||0)<n&&count<24){
    const ready=suppliers.filter(p=>(s.cool[p.id]||0)<=s.clock).sort((v,w)=>Math.hypot(v.x-p.position.x,v.z-p.position.z)-Math.hypot(w.x-p.position.x,w.z-p.position.z));const v=ready[0]||suppliers[0];count++;
    if((s.cool[v.id]||0)>s.clock){
     const camp=s.pieces.find(b=>b.id==='B02');if(!camp)fault('no camp to rest at');
     approach(camp);g.manage(camp);
     const rest=[...b.body.querySelectorAll('button')].find(e=>e.textContent==='休息并设为营地');rest.click();close();
     continue;
    }
    action(v);close();
   }
   if((s.bag[key]||0)<n)fault('stock '+key);return;
  }
  if(r.id==='R07')stock('clay_bowl',1);
  while((s.bag[key]||0)<n){
   for(const [item,qty]of Object.entries(r.cost))stock(item,qty);
   if(r.at==='bench')approach({x:49,z:-75});
   if(r.at==='fire')approach(s.pieces.find(v=>v.id==='B04'));
   if(r.at==='forge')approach(art.points.find(v=>v.id==='forge'));
   if(r.at==='optics')approach(art.points.find(v=>v.id==='optics'));
   b.focusPlan('制作',r.id);const make=b.body.querySelector('[data-craft="'+r.id+'"]');if(!make)fault('recipe unavailable '+r.id);
   make.click();const text=b.status.textContent;if(!text.startsWith('制成'))fault(r.id+' '+text);close();
  }
 }
 while(s.target){
  const t=s.target;window.campaignStage=t.id;const v=art.points.find(p=>p.id===t.id&&(!ending||!t.alternative||p.alternate));
  if(t.id==='harbor'&&g.ferryCrisis){
   const point=ending?g.ferryCrisis.signal:g.ferryCrisis.crate,expected=ending?'signal':'crate';
   if(walk)nav.travel(point,()=>g.nearestPoint()?.id===point.id);
   else if(ending)g.move(point.x,point.z);
   else{g.move(point.x,point.z,0,point.y-.85);p.mode='swim';}
   if(g.nearestPoint()?.id!==point.id)fault('ferry rescue point '+point.id+' unreachable');
   I.pressed.add('KeyE');g.before(.02);I.pressed.clear();
   if(s.firstFerry.outcome!==expected)fault('ferry outcome '+s.firstFerry.outcome+' expected '+expected);
  }
  if(walk&&['launch','brace','forge'].includes(t.id)){stock('boiled_water',14);stock('roast_plant',9);}
  if(t.id==='cut_route'&&!ending){
   stock('driftwood',9);const def=pieces.find(p=>p.id==='B25');
   approach({x:-68.1,z:-196,precise:true});p.yaw=2.38;b.filter='';b.open('建造');b.body.querySelector('[data-piece="'+def.id+'"]').click();
   I.pressed.add('KeyE');g.before(.02);I.pressed.clear();
   if(!s.pieces.some(b=>b.id==='B25'))fault('bridge '+g.placementMessage);
  }
  if(t.camp){
   for(const [i,id]of ['B02','B04'].entries()){
    const def=pieces.find(p=>p.id===id);for(const[k,n]of Object.entries(def.cost))stock(k,n);
    approach({x:33+i*6,z:-83,precise:true});p.yaw=0;b.filter='';b.open('建造');b.body.querySelector('[data-piece="'+def.id+'"]').click();
    // Face a buildable clearing; nearby trunks can occupy the old fixed camp pitch.
    for(let turn=1;turn<=24&&g.placement().err;turn++)p.yaw=turn*Math.PI/12;
    I.pressed.add('KeyE');g.before(.01);I.pressed.clear();
    if(!s.pieces.some(o=>o.id===id))fault('build '+id+' '+b.msg.textContent);
   }
  }
  for(const[k,n]of Object.entries(t.cost||{}))stock(k,n);
  if(t.tool&&!s.bag[t.tool])stock(t.tool,1);
  if(walk&&v.alternate&&t.id==='salt_aid'){
   approach({x:320,z:332,id:'外侧航道'});approach({x:-330,z:310,id:'港外礁带'});
  }
  if(walk&&ending&&t.id==='roster'){
   // Leave the wreck by sea, around the west coast of South Reef.
   approach({x:-310,z:2010,id:'沉船外海'});approach({x:-360,z:1660,id:'南礁西岸'});
   approach({x:-190,z:1280,id:'南礁北口'});approach({x:125,z:550,id:'初望屿东航道'});
  }
  action(v);
  if(t.id==='harbor')sailToHarbor();
  if(t.id==='tang'&&!s.saltRescue){
   b.body.querySelectorAll('button')[1].click();close();action(v);
  }
  if(b.tab==='设备'){
   const settings={salt_aid:[0,2,1],pump:[2,0,1],west_vane:[2,1],east_drum:[0,2]};
   const key=v.alternate&&t.id==='salt_aid'?'barge':t.id;const target=key==='barge'?[1,1,2]:settings[key],values=s.settingsAtSite[key];for(let i=0;i<target.length;i++)
    while(values[i]!==target[i])b.body.querySelectorAll('button')[i].click();
   b.body.querySelectorAll('button')[target.length].click();
  }else if(t.id==='reef_survey'&&b.tab==='海图'){
   const correct=b.body.querySelector('[data-chart-correction]');if(!correct)fault('chart correction');correct.click();
  }else if(v.choices){
   const select=t.id==='ending'||t.id==='slip'?ending:t.id==='zhou'&&hostile?1:t.answer??0;
   const buttons=b.body.querySelectorAll('button');if(!buttons[select])fault('dialog '+t.id);buttons[select].click();
   if(t.id==='zhou'&&hostile){
    for(let n=0;n<400&&g.encounter.point;n++){
     const e=g.encounter.enemy,d=Math.hypot(e.x-p.position.x,e.z-p.position.z);
     p.yaw=Math.atan2(p.position.x-e.x,p.position.z-e.z);
     I.keys.clear();
     if(d>1.40)I.keys.add('KeyW');
     if(d<1.55)I.pressed.add('Mouse0');
     g.before(1/30);
     p.update(1/30);I.pressed.clear();
    }
    I.keys.clear();
   }
  }
  if(!s.has(t.id))fault('interaction '+t.id+' '+b.body?.textContent);
  log.push(t.id);close();
 }
 const sideLog=[];
 if(walk){
  const tours=art.points.filter(p=>p.ending===s.ending||p.project&&((ending===0&&p.project==='reef')||(ending===1&&['east','west'].includes(p.project))));
  const extras=ending===0?['F01','F02','F03','F04','F05','F06','F07','F08','F09','F10','F11','F12','C-falls','C-kiln','shaft','tide_arch','white_tunnel','eye','mast']:['letter','reply','rain_tank','rain_gauge','rain_filter','rain_gate','mate','marks','backup'];
  tours.push(...extras.map(id=>art.points.find(p=>p.id===id)));
  for(const t of tours){
   window.campaignStage=t.id;
   if(sideLog.length%5===0){stock('boiled_water',8);stock('roast_plant',5);}
   for(const [k,n]of Object.entries(t.cost||{}))stock(k,n);
   if(t.id==='marks'){
    approach({x:49,z:-60,id:'旧港泊位'});approach(art.points.find(p=>p.id==='scout'&&p.alternate));
   }
   action(t);if(t.choices)b.body.querySelectorAll('button')[t.answer].click();
   if(!s.has(t.id))fault(t.id+' '+b.body.textContent);sideLog.push(t.id);close();
  }
 }
 return {sideLog,travel:nav?.stats,steps:log.length,ending:s.ending,worldObjects:s.pieces.length,entries:s.journal.length,position:p.position.toArray(),last:log.at(-1),errors:art.errors};
}
