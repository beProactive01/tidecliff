import {openingStep} from './Opening.js';
import {headlandEncounter,soundShelf} from './Headland.js';
import {Harvest} from './Harvest.js';
import {restored,projects,epilogues} from './CoastalSurvey.js';
import {operationFor,operate} from './FieldOperations.js';
import {placement,restoreCampSupports,anchorAt,storeItem,drawWater,climate} from './Camp.js';
import {FerrySailing} from './FerrySailing.js';
import {SeaLife} from './SeaLife.js';
import {Controls} from './Controls.js';
import {Encounter} from './Encounter.js';
import {Threats} from './Threats.js';
import {Fieldwork} from './Fieldwork.js';
import {Voyage,names,pieces,recipeList,stations,format} from './Voyage.js';
import {boardById,boardStatus,takeOffer,offerLine} from './Commission.js';
import {Scenery} from './Scenery.js';
import {weapons,equippedWeapon} from './Weapons.js';
import {Book} from './Book.js';
import {route} from './Route.js';
import {firstFerryActive,finishFirstFerry} from './FirstFerry.js';
import {holdingRoom,detain,releaseDetention,reclaimKit} from './Detention.js';
import {islandAt} from './Archipelago.js';
import {landings} from './Trails.js';
import {advancePilotage,dockMooring,pilotageStops} from './Pilotage.js';
import {Vector3} from '../engine/index.js';
const definitions=new Map(pieces.map(p=>[p.id,p]));
const storySlot='tidecliff.tidewater.v1';
const slots={story:storySlot,beginner:storySlot+'.beginner'};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const saltStops=pilotageStops(landings().find(p=>p.id==='salt-dock'));
// Outbound mail-boat runs from the harbour: each opens after its island's story beat and costs three rations.
const ferryDestinations=[
 {id:'salt',name:'盐叶岛',unlocked:s=>s.has('salt_aid')},
 {id:'reef',name:'南礁岛',unlocked:s=>s.has('shen')},
 {id:'cape',name:'黑岬岛',unlocked:s=>s.has('zhou')},
];
const prepareFor={
 launch:['tang','salt_door'],salt_ditch:['tang','salt_door'],
 soundings:['buoy_line'],airbox:['shen'],shen:['shen'],scout:['bulkhead','power'],
};
const locations={wreck:'初望屿南滩的木屋',staff:'初望屿东北岸',bell:'初望屿南岸',harbor:'南岸短栈桥',log:'白墙港长栈桥西侧',camp:'旧港西侧营地',cave:'港西北的柏谷石洞',ridge_lamp:'白墙港西北山脊',tang:'白墙港东南的盐叶岛',wind:'旧港长栈桥西侧水下',shen:'盐叶岛西南的南礁岛',bulkhead:'白墙港西面的黑岬岛',west_book:'长风岛东岸',east_staff:'雾岭岛南岸',aligned:'初望屿内陆'};
function validSave(data){
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const counts=v=>record(v)&&Object.values(v).every(n=>Number.isFinite(n)&&n>=0);
 return data?.v===1&&Number.isInteger(data.step)&&data.step>=0&&data.step<=route.length
  &&counts(data.bag)&&record(data.known)&&record(data.seen)&&counts(data.cool)
  &&Array.isArray(data.journal)&&data.journal.every(j=>typeof j?.text==='string')
  &&Array.isArray(data.pieces)&&data.pieces.every(b=>b&&pieces.some(def=>def.id===b.id)
   &&[b.x,b.y,b.z,b.yaw,b.uid].every(Number.isFinite)&&counts(b.stock))
  &&(!data.options||record(data.options.bindings))&&Number.isFinite(data.clock);
}
function load(slot){
 for(const k of [slot,slot+'.bak'])try{const data=JSON.parse(localStorage.getItem(k));if(validSave(data))return data;}catch{}
 return null;
}
export class Expedition{
 constructor(app){
  this.app=app;this.state=new Voyage();this.art=new Scenery(app);this.book=new Book(this);
  this.ferry=new FerrySailing(this);this.encounter=new Encounter(this);this.sea=new SeaLife(this);this.active=false;this.timer=0;this.saveTimer=0;this.wild=[];this.rotation=0;
 }
 async init(){
  await this.art.init();
  this.move(13,528,.85);this.art.streamNear(13,528);
 }
 get opening(){return openingStep(this);}
 get taskSite(){
  if(this.state.passage)return this.ferry.next;
  const {target,detention}=this.state;
  if(detention?.phase==='held')return this.art.holdingLatch;
  if(!target)return null;
  const primary=this.art.points.find(p=>p.id===target.id&&!p.alternate);
  if(!target.alternative||!primary)return primary;
  const other=this.art.points.find(p=>p.id===target.id&&p.alternate);
  const player=this.app.player.position;
  return other&&dist(player,other)<dist(player,primary)?other:primary;
 }
 get ferryCrisis(){
  const s=this.state;
  if(!firstFerryActive(s))return null;
  return {crate:this.art.ferryCargo,signal:this.art.ferrySignal,seconds:Math.max(0,Math.ceil(s.firstFerry.until-s.clock))};
 }
 get navigation(){
  const s=this.state,p=this.app.player;
  if(s.passage||s.target?.id!=='salt_ditch'||s.has('salt-dock')||islandAt(p.position.x,p.position.z)?.id==='salt')return null;
  const aboard=p.mode==='boat'||p.mode==='deck';
  const index=aboard?advancePilotage(saltStops,s.firstVoyageLeg,this.app.boatCtl.position):0;
  return {next:saltStops[index],stops:saltStops,index,aboard};
 }
 trackPilotage(){
  const nav=this.navigation;
  if(nav?.aboard&&nav.index!==this.state.firstVoyageLeg)this.state.firstVoyageLeg=nav.index;
 }
 departureNeeds(){
  const target=this.state.target;
  if(!target)return [];
  const steps=[target,...(prepareFor[target.id]||[]).map(id=>route.find(p=>p.id===id))];
  const items=new Map(),bag=this.state.bag;
  for(const step of steps){
   const cost={...step.cost};
   if(step.tool)cost[step.tool]=1;
   for(const [id,want] of Object.entries(cost)){
    const recipe=recipeList.find(r=>r.out===id),station=recipe&&stations[recipe.at];
    items.set(id,{id,name:names[id]||id,have:bag[id]||0,want:Math.max(want,items.get(id)?.want||0),station});
   }
  }
  return [...items.values()];
 }
 savedModes(){return Object.keys(slots).filter(mode=>load(slots[mode]));}
 begin(mode){
  if(this.active||!Object.hasOwn(slots,mode))return;
  this.slot=slots[mode];
  const saved=load(this.slot);
  this.state=new Voyage(saved||{});
  if(!saved&&mode==='beginner'){this.state.lesson={};this.state.food=65;this.state.water=58;}
  this.fauna=new Fieldwork(this);this.harvest=new Harvest(this);this.controls=new Controls(this);
  this.threats=new Threats(this);
  this.resourceSites=[...this.art.points.filter(p=>p.kind==='gather'),...this.harvest.ores];
  const s=this.state,a=this.app;
  const fish=a.game.state;
  if(mode==='beginner')fish.storageKey+='.beginner';
  if(!fish.fromJSON(s.fish))fish.load();
  a.game.applyGear();
  if(s.lampUntil>s.clock)a.localLights.toggleFlashlight(true);
  this.art.ferrySlot.when=()=>s.has('bell')&&!s.passage;this.art.returnFerrySlot.when=()=>s.has('harbor')&&!s.passage;this.art.rescueSlot.when=()=>s.ending==='rescue';
  this.art.syncFerryDecks(s);a.player.pilotFerry=dt=>this.ferry.tick(dt);
  a.player.packFactor=()=>this.loadFactor||1;a.player.steady=()=>s.options?.steady;a.player.swimGear=()=>s.bag.flippers?1.42:1;
  a.player.combatContact=p=>this.encounter.resolvePlayer(p);
  restoreCampSupports(s.pieces,definitions,{ground:(x,z)=>this.art.ground(x,z),hutFloor:this.art.hutFloor});
  for(const b of s.pieces)this.art.build(b);
  if(Number.isFinite(s.hour))a.settings.timeOfDay=s.hour;
  const b=a.boatCtl,pose=s.pose;
  if(s.boat&&Number.isFinite(s.boat.x+s.boat.z+s.boat.yaw)&&this.art.ground(s.boat.x,s.boat.z)<-.5){
   b.position.set(s.boat.x,0,s.boat.z);b.quaternion.setFromAxisAngle(new Vector3(0,1,0),s.boat.yaw);
   b.moored=true;b.mooring.anchor.copy(b.position);b.mooring.heading=s.boat.yaw;
  }
  if(pose&&Number.isFinite(pose.x+pose.z+pose.y+pose.yaw)){
   const shore=this.art.ground(pose.x,pose.z);
   const stranded=pose.mode==='swim'&&shore>.3;
   this.move(pose.x,pose.z,pose.yaw,stranded?shore+.10:pose.y);a.player.pitch=pose.pitch||0;
   if(pose.mode==='deck'||pose.mode==='boat'){a.player.boardBoat();if(pose.mode==='boat')a.player.takeHelm();}
   else if(pose.mode==='swim'&&!stranded){
    if(s.air<15||s.health<10){const refuge=s.camp||s.checkpoint||{x:13,z:528};this.move(refuge.x,refuge.z);s.health=Math.max(35,s.health);s.air=100;}
    else a.player.mode='swim';
   }
  }else if(mode==='beginner')this.move(-6,528,Math.atan2(-7,3));
  else this.move(5,529,Math.PI/4);
  this.art.updateFruit(s);this.art.streamNear(a.player.position.x,a.player.position.z);
  this.art.updateDetention(s);
  this.active=true;if(s.passage)this.ferry.board();this.book.refresh();this.save();
  window.addEventListener('pagehide',()=>this.save());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.save();});
  const otherOverlay=()=>{
   const ui=a.ui?.ui, hud=a.game.hud;
   return ui?.panelOpen||ui?.photoMode||ui?.helpOpen||hud?.invOpen||hud?.standOpen||hud?.catchOpen;
  };
  window.addEventListener('keydown',e=>{
   if(!this.active||e.repeat)return;
   if(e.code==='Escape'&&a.ui?.ui.photoMode){
    e.preventDefault();e.stopImmediatePropagation();a.ui.ui.setPhotoMode(false);return;
   }
   if(e.code==='Escape'&&!this.book.tab&&!otherOverlay()){
    e.preventDefault();e.stopImmediatePropagation();this.book.open('设置');return;
   }
   if(this.book.tab&&e.code!=='Escape'&&e.target?.matches?.('input, select, textarea, [contenteditable]'))return;
   const map={KeyM:'海图',KeyB:'行囊',KeyJ:'日志',KeyK:'制作'};
   if(this.book.tab&&(e.code==='Escape'||map[e.code]===this.book.tab)){e.preventDefault();e.stopImmediatePropagation();this.book.close();return;}
   if(map[e.code]){e.preventDefault();e.stopImmediatePropagation();this.book.open(map[e.code]);return;}
   if(this.book.tab){if(!['Tab','Enter','Space'].includes(e.code))e.stopImmediatePropagation();return;}
   if(e.code==='F5'){e.preventDefault();if(this.save(true))this.book.feedback('已存档。');}
  },true);
  let locked=document.pointerLockElement===a.engine.domElement;
  document.addEventListener('pointerlockchange',()=>{
   const wasLocked=locked;
   locked=document.pointerLockElement===a.engine.domElement;
   // Browsers can consume Escape when they release the pointer.
   if(wasLocked&&!locked&&this.active&&document.hasFocus()&&!document.hidden&&!this.book.tab&&!otherOverlay())this.book.open('设置');
  });
 }
 move(x,z,yaw=0,y){
  this.collection=null;
  const p=this.app.player;p.mode='walk';p.position.set(x,y??Math.max(this.art.ground(x,z),this.app.colliders.groundHeightAt(x,z,this.art.ground(x,z)+2))+.08,z);
  p.velocity.set(0,0,0);p.yaw=yaw;p.pitch=-.045;p._camY=null;p.waterMean=null;p.grounded=false;
  const post=this.app.post;if(post){post._hasPrev=false;post.taau._needsRestart=true;}
 }
 save(manual=false){
  if(!this.active)return;
  const slot=this.slot,p=this.app.player,b=this.app.boatCtl,s=this.state;
  s.hour=this.app.settings.timeOfDay;s.fish=this.app.game.state.toJSON();
  s.pose={x:p.position.x,y:p.position.y,z:p.position.z,yaw:p.yaw,pitch:p.pitch,mode:p.mode};
  s.boat={x:b.position.x,z:b.position.z,yaw:b.getYaw()};
  try{const previous=localStorage.getItem(slot);if(previous){let safe=false;try{safe=validSave(JSON.parse(previous));}catch{}if(safe)localStorage.setItem(slot+'.bak',previous);}localStorage.setItem(slot,JSON.stringify(s));this.saveFailed=false;return true;}
  catch{if(manual||!this.saveFailed)this.book.feedback('这次没存上。浏览器的存储可能关了。');this.saveFailed=true;return false;}
 }
 hint(){
  const s=this.state,t=s.target;
  if(s.detention?.phase==='held')return '走廊边有扇铁门。可以给看守看信，也可以扳开门闩。';
  if(firstFerryActive(s))return '下水捞橙色箱子，或者去高处摇铃。来不及的话，也可以等船靠岸。';
  if(!t){const next=epilogues.find(v=>v.ending===s.ending&&!s.has(v.id));return next?'接下来可以去'+next.name+'。'+(next.needs.length?s.known[next.needs[0]]:'去白墙港长栈桥。'):'任务已完成，可以继续探索和建造。';}
  const next=this.navigation?.next||this.taskSite||t;
  const p=this.app.player.position,dx=next.x-p.x,dz=next.z-p.z;
  const bearing=['北','东北','东','东南','南','西南','西','西北'][((Math.round(Math.atan2(dx,-dz)/(Math.PI/4))%8)+8)%8];
  return [next.alternate||next.id!==t.id?next.name:locations[t.id],bearing+' '+Math.round(Math.hypot(dx,dz))+' 米'].filter(Boolean).join('　·　');
 }
 at(){
  const p=this.app.player.position,s=this.state,at=['hand'];
  if(dist(p,{x:49,z:-75})<18||dist(p,{x:-85,z:-215})<5)at.push('bench');
  if(dist(p,{x:49,z:-60})<7)at.push('slip');
  if(s.has('forge')&&dist(p,{x:-110,z:-238})<6)at.push('forge','stove');
  if(s.has('optics')&&dist(p,{x:-98,z:-244})<6)at.push('optics');
  for(const b of s.pieces)if(dist(p,b)<5){const station=pieces.find(v=>v.id===b.id)?.station||({B20:'stove'})[b.id];if(station)at.push(station);if(station==='stove')at.push('fire');}
  return [...new Set(at)];
 }
 use(k){
  const s=this.state;
  if(!(s.bag[k]>0))return '背包里没有'+(names[k]||k)+'。';
  if(weapons[k]){
   s.use(k);
   if(equippedWeapon(s)?.id===k&&this.app.game.rod.equipped){
    this.app.game.cancelLine(true);this.app.game.rod.equip(false);
   }
   this.save();return '';
  }
  if(k==='sounding_lead')return soundShelf(this.app);
  if(k==='depth_spool')return '去西边的雨布帐篷，用桌上的尺子给测深绳重新做标记。';
  if(k==='survey_crank')return '用这个摇柄可以打开西岬测深站的门。';
  if(k==='waterskin'){
   if(!(s.waterCharge>0))return '水袋空了。去淡水点取水就能装满。';
   s.waterCharge--;s.water=Math.min(100,s.water+28);this.save();return '喝了一口水。还剩 '+s.waterCharge+' 份。';
  }
  if(k==='food_kit'){if(!s.bag.berries)return '需要搭配一份野果。';s.transfer({berries:-1,food_kit:-1,trip_food:1});this.save();return '';}
  if(k==='lantern'||k==='torch'){if(!s.bag[k])return '背包里没有灯。';if(k==='lantern'&&!s.bag.workshop_resin)return '灯要补树脂油。';if(k==='lantern')s.bag.workshop_resin--;else s.bag.torch--;this.app.localLights.toggleFlashlight(true);s.lampUntil=s.clock+(k==='torch'?240:720);return '';}
  if(k==='boat_kit'&&['boat','deck'].includes(this.app.player.mode)){s.bag[k]--;s.hull=Math.min(100,(s.hull??100)+60);return '';}
  if(k==='care_kit'){if(!s.bag[k])return '没有养护包。';s.bag[k]--;s.wear={};return '';}
  if(k==='plant_bait'||k==='fish_bait'){s.bag[k]--;s.baitUntil=s.clock+150;return '挂好饵了。接下来两分半，鱼更容易咬钩。';}
  if(k==='chart_pack'){s.bag[k]--;const p=this.app.player.position;s.marks??=[];s.marks.push([Math.round(p.x),Math.round(p.z)]);return '已在海图上标下当前位置。';}
  if(k==='tide_note')return '现在'+(s.lowTide()?'是低潮，潮池和海草结都能采，窗口约两个半小时':s.tide()>0?'潮位偏高，潮池还淹着；低潮前后两个半小时才能采':'潮位正在退低，快到低潮了')+'。进海洞前，先看看洞口的水位。';
  if(k==='track_note'){const a=this.fauna.actor.filter(a=>[43,44,45].includes(a.id)).sort((a,b)=>dist(a,this.app.player.position)-dist(b,this.app.player.position))[0];return '最近的足迹在 '+Math.round(dist(a,this.app.player.position))+' 米外的'+a.region+'。';}
  const previousAir=s.air,previousCount=s.bag[k],text=s.use(k);
  if(k==='air_kit'&&s.air>previousAir)this.app.audio?.airRefill();
  this.save();return s.bag[k]===previousCount?text:'';
 }
 manage(b){
  const def=pieces.find(r=>r.id===b.id),s=this.state,B=this.book;
  B.open('营地',body=>{
   const h=document.createElement('h2');h.textContent=def.name;body.append(h);
   if(['B01','B02','B37'].includes(b.id))body.append(B.btn('休息并设为营地',()=>{s.camp={x:b.x+2,z:b.z};s.clock+=1440;this.app.settings.timeOfDay=7.3;s.stamina=100;s.health=Math.min(100,s.health+15);B.close();this.save();}));
   if(def.store){
    for(const [k,n] of Object.entries(s.bag).filter(([,n])=>n>0))body.append(B.btn('存 '+(names[k]||k)+' ×1',()=>{const before=s.bag[k],msg=storeItem(s,b,k);this.save();this.manage(b);if(s.bag[k]===before)B.feedback(msg);}));
    for(const [k,n] of Object.entries(b.stock).filter(([,n])=>n>0))body.append(B.btn('取 '+(names[k]||k)+' ×'+n,()=>{const qty=b.stock[k]||0;s.transfer({[k]:qty});delete b.stock[k];this.save();this.manage(b);}));
   }
   const relocation=()=>{this.plan=def;this.rotation=b.yaw;B.close();};
   body.append(B.btn(b.locked?'解锁':'锁住',()=>{b.locked=!b.locked;this.save();this.manage(b);}),
    B.btn('再放一个',()=>{this.moving=null;relocation();}));
   if(!b.locked&&!s.pieces.some(p=>p.support===b.uid))body.append(B.btn('搬到别处',()=>{this.moving=b;relocation();}));
   if(b.id==='B16'||b.id==='B33')body.append(B.btn(b.id==='B16'?(b.open?'关门':'开门'):(b.off?'点灯':'熄灯'),()=>{
    if(b.id==='B16')b.open=!b.open;else b.off=!b.off;
    this.art.demolish(b);this.art.build(b);this.save();B.close();}));
   if(b.id==='B26')body.append(B.btn('沿绳攀爬',()=>{
    const rock=anchorAt(b);if(!rock){B.feedback('把绳锚搬到海图标出的凹槽石旁。');return;}
    const [, ,topX,topZ]=rock;s.anchorBack={x:b.x,z:b.z,topX,topZ};this.move(topX,topZ);B.close();this.save();}));
   if(b.id==='B31')body.append(B.btn('登船出港',()=>{const boat=this.app.boatCtl;boat.position.set(b.x,0,b.z);boat.moored=false;this.app.player.boardBoat();this.app.player.takeHelm();B.close();this.save();}));
   if(b.id==='B32')body.append(B.btn('系泊或放开缆绳',()=>{
    const boat=this.app.boatCtl;if(dist(b,boat.position)>13){B.feedback('把船驶到浮标旁再系泊。');return;}
    boat.moored=!boat.moored;boat.mooring.anchor.copy(boat.position);boat.mooring.heading=boat.getYaw();B.close();this.save();}));
   if(b.id==='B35')body.append(B.btn('校准信标',()=>{if(!s.has('mount')){B.feedback('先把主灯镜座装好。');return;}
    s.marks??=[];for(const l of this.art.lamps){const {x,z}=l.source.position;if(s.has(l.id)&&!s.marks.some(m=>m[0]===x&&m[1]===z))s.marks.push([x,z]);}B.open('海图');this.save();}));
   if(b.id==='B40')body.append(B.btn(b.armed?'收陷阱':'放饵（浆果 ×1）',()=>{const wasArmed=b.armed,msg=wasArmed?s.emptyTrap(b):s.armTrap(b);this.save();this.manage(b);if(wasArmed||!b.armed)B.feedback(msg);}));
   if(b.id==='B08')body.append(B.btn('拧干并晾起湿衣',()=>{s.wet=0;B.close();this.save();}));
   if(b.id==='B07'||b.id==='B38')body.append(B.btn('查看回程',()=>B.open('海图')));
   if(b.id==='B22'||b.id==='B23')body.append(B.btn(b.id==='B22'?'净化一份原水':'取雨水　'+Math.floor(b.rain||0)+'/12',()=>{const before=s.bag.boiled_water,msg=drawWater(s,b);this.save();this.manage(b);if(s.bag.boiled_water===before)B.feedback(msg);}));
   if(b.id==='B30'||b.id==='B39')body.append(B.btn('在浮台休息',()=>{if(this.app.player.position.y<-.8){B.feedback('先沿缆绳浮到水面。');return;}s.air=100;s.stamina=Math.min(100,s.stamina+20);B.close();this.save();}));
   if(b.id==='B08')body.append(B.btn(b.drying?'取风干口粮':'挂一份肉或鱼',()=>{
    if(b.drying){if(s.clock<b.drying){B.feedback('还在晾，大约要再等 '+Math.ceil(b.drying-s.clock)+' 秒。');return;}b.drying=0;s.transfer({trip_food:1});}
    else{const raw=s.bag.meat?'meat':'fish_raw';if(!(s.bag[raw]>0)){B.feedback('需要一份生肉或生鱼。');return;}s.bag[raw]--;b.drying=s.clock+95;}
    this.save();this.manage(b);}));
   if(this.at().length>1)body.append(B.btn('在这里加工',()=>B.open('制作')));
   body.append(B.btn('拆除并返还部分材料',()=>{const r=s.remove(b);if(r!==true){B.feedback(r);return;}this.art.demolish(b);this.save();B.close();}));
  });
 }
 clearPreview(){
  if(this.preview){this.app.scene.remove(this.preview);this.preview.ownedGeometry?.dispose();this.preview=null;}
  this.previewId=null;
 }
 placement(){
  const p=this.app.player,s=this.state,def=this.plan,{hutFloor,hutWalls}=this.art;
  const inside=def.id==='B01'&&Math.abs(p.position.x-hutFloor.center.x)<hutFloor.half.x&&Math.abs(p.position.z-hutFloor.center.z)<hutFloor.half.z+.25;
  const reach=inside?1.65:3.4;
  const x=p.position.x-Math.sin(p.yaw)*reach,z=p.position.z-Math.cos(p.yaw)*reach;
  const at=placement(def,{x,z,yaw:this.rotation},{hutFloor,hutWalls,ground:(x,z)=>this.art.ground(x,z),points:this.art.points,objects:s.pieces,player:{...p.position,yaw:p.yaw},moving:this.moving?.uid},definitions);
  if(!at.err&&this.harvest.overlaps(at,def).length)at.err="先清除占地的树干或矿石。";
  return at;
 }
 correctChart(){
  const pending=this.state.chartDraft;
  if(!pending||this.state.target?.id!=='reef_survey')return;
  const site=this.art.points.find(p=>p.id==='reef_survey'&&!!p.alternate===pending.alternate);
  if(site)this.interact(site,undefined,true);
 }
 settleFerry(outcome){
  const text=finishFirstFerry(this.state,outcome);
  if(!text)return;
  this.art.updateFirstFerry(0,this.state);
  const s=this.state;
  if(s.firstFerry.outcome==='crate')this.book.feedback('箱子里有补给，也有阿棠的字条。');
  this.save();
 }
 enterDetention(){
  const s=this.state;
  detain(s);
  this.move(holdingRoom.x,holdingRoom.z,Math.PI,this.art.holdingLatch.y+.06);
  this.art.updateDetention(s);this.art.streamNear(holdingRoom.x,holdingRoom.z);
  this.save();
 }
 interact(p,choice,resolved=false){
  if(!p)return;
  const s=this.state,B=this.book;
  if(p.kind==='threat-cache'){B.feedback(this.threats.claim());return;}
  if(p.kind==='ferry-crisis'){
   if(this.nearestPoint()?.id===p.id)this.settleFerry(p.id==='ferry-crate'?'crate':'signal');
   return;
  }
  if(p.kind==='detention'){
   if(p.id==='detention-kit'){
    const text=reclaimKit(s);if(!text)return;
    this.art.updateDetention(s);B.feedback(text);this.save();return;
   }
   if(s.detention?.phase!=='held')return;
   if(choice===undefined){
    B.dialog('黑岬看守',{question:'门外有人。门框底下还有个能从里面扳动的闩。',choices:['把阿棠的信递出去','扳开门闩']},i=>this.interact(p,i));return;
   }
   releaseDetention(s,choice===0);
   this.art.updateDetention(s);B.close();this.save();return;
  }
  if(p.id==='ferry-land'){if(s.passage)this.ferry.arrive();return;}
  if(p.id==='ferry-climb'){
   const box=this.app.colliders.groundBoxAt(this.app.player.position.x,this.app.player.position.z,3,1);
   if(box?.ferry)this.move(box.center.x,box.center.z,this.app.player.yaw,box.top);
   return;
  }
  if(p.kind==='ferry'&&(p.id==='harbor'||p.id==='ferry_return')){
   const outward=p.id==='harbor';
   if(!this.ferryCrisis&&(s.has('harbor')||outward&&s.target?.id==='harbor'))this.ferry.start(outward?'first':'port',outward?'port':'first');
   return;
  }
  if(p.kind==='ferry'&&p.fare){
   if(!s.enough(p.fare)){B.feedback('船费要 '+format(p.fare)+'。');return;}
   if(p.dest==='islands'){
    const options=ferryDestinations.filter(d=>d.unlocked(s));
    if(!options.length){B.feedback('还没有别的岛开通邮渡。先去把那些岛的航线查清。');return;}
    B.dialog('邮渡出港',{question:'去哪座岛？船费 '+format(p.fare)+'。',choices:options.map(d=>d.name)},i=>{
     if(!s.enough(p.fare)){B.feedback('干粮不够付船费。');return;}
     this.ferry.start('port',options[i].id,p.fare);});
    return;
   }
   this.ferry.start(p.id.slice(6),'port',p.fare);return;
  }
  if(p.kind==='headland'){headlandEncounter(this,p);return;}
  if(p.kind==='harvest'){this.harvest.hit(p);return;}
  if(p.id==='anchor-return'){this.move(s.anchorBack.x,s.anchorBack.z);s.anchorBack=null;this.save();return;}
  if(p.building){this.manage(p.building);return;}
  if(p.creature){this.fauna.interact(p);return;}
  if(p.kind==='stone-seat'){B.dialog(p.name,{text:'在石槽旁建绳锚，就能爬上去。'});return;}
  if(p.project==='east'&&[0,3].includes(p.stage)&&restored(s,'east')){B.feedback(s.gather({id:'east-spring-'+p.stage,gift:{boiled_water:4,raw_water:4},regrow:150}));this.save();return;}
  if(p.project==='west'&&[0,3].includes(p.stage)&&restored(s,'west')){
   B.dialog('长风岛索道',{question:'索道修好了，可以坐货斗过去。',choices:['留在这里','坐货斗到对面']},i=>{if(i){const [,x,z]=projects[0].sites[p.stage===0?3:0];this.move(x+1.4,z+1.3);s.clock+=85;this.save();}B.close();});return;
  }
  if(p.project==='mangrove'&&[0,3].includes(p.stage)&&restored(s,'mangrove')){B.feedback(s.gather({id:'barge-hold-'+p.stage,gift:{driftwood:4,old_cloth:2,salt:2},regrow:1440}));this.save();return;}
  if(p.project==='pine'&&p.stage===3&&restored(s,'pine')){const cx=Math.floor(p.x/20),cz=Math.floor(p.z/20);for(let j=-15;j<=15;j++)for(let i=-15;i<=15;i++)if(i*i+j*j<=225)s.seen[(cx+i)+','+(cz+j)]=1;this.save();return;}
  if(p.kind==='board'&&p.board){const board=boardById(p.board);if(!board)return;
   B.open('委托板',body=>{const h=document.createElement('h2');h.textContent=board.name;body.append(h);const meta=document.createElement('p');meta.className='tc-meta';meta.textContent='用东西换补给。每项委托一天能交一次。';body.append(meta);const st=boardStatus(s,board);
    board.offers.forEach((o,i)=>{const b=B.btn((st.done[i]?'✓ ':'')+offerLine(o),()=>{const msg=takeOffer(s,board,i);this.save();this.interact(p);if(!boardStatus(s,board).done[i])B.feedback(msg);});if(st.done[i])b.disabled=true;body.append(b);});});return;}
  if(p.id==='salt-plot'){if(!s.has('salt_aid')){B.feedback('盐田的渠还没修通，这里种不了东西。');return;}
   const msg=s.plot&&s.clock>=s.plot.at?s.harvestPlot():s.plot?'菜畦还在长，约 '+Math.ceil((s.plot.at-s.clock)/60)+' 分钟后成熟。':s.plantPlot(s.bag.spoiled_food>0);B.feedback(msg);this.save();return;}
  if(p.kind==='hoist'){const other=this.art.points.find(v=>v.kind==='hoist'&&v.top!==p.top);this.move(other.x,other.z,this.app.player.yaw,other.y+.12);this.save();return;}
  if(p.kind==='dock'){
   const boat=this.app.boatCtl;
   if(dist(boat.position,p)<55){const {x,z}=dockMooring(p);boat.position.set(x,0,z);boat.mooring.anchor.copy(boat.position);boat.mooring.heading=boat.getYaw();boat.moored=true;}
   else if(!s.has(p.id))B.feedback('已在海图上标出这个码头。');
   s.known[p.id]=p.name;this.save();return;
  }
  if(p.kind==='gather'){B.feedback(s.gather(p));this.save();return;}
  if(p.id==='rain_tank'&&s.has('rain_gate')){B.feedback(s.gather({id:'spring-restored',gift:{boiled_water:2},regrow:180}));this.save();return;}
  if(p.id==='log'&&s.ending==='rescue'&&s.clock>=(s.nextRelief||0)){s.transfer({boiled_water:4,trip_food:2,workshop_iron:2});s.nextRelief=s.clock+1440;B.feedback('救援船送来了今天的补给。');this.save();return;}
  if(p.kind==='track'){B.dialog(p.name,{text:p.detail});if(!s.has(p.id)){s.known[p.id]=p.detail;s.journal.push({title:p.name,text:p.detail});this.save();}return;}
  if(p.id==='reef_survey'&&!resolved&&s.target?.id===p.id){
   s.chartDraft={alternate:!!p.alternate};
   this.save();B.open('海图');return;
  }
  if(p.id==='tang'&&s.target?.id==='tang'&&!s.saltRescue){this.threats.saltInteraction(p,choice);return;}
  if(p.id==='zhou'&&choice===1&&!resolved){this.encounter.begin(p,choice);return;}
  const op=operationFor(p);
  if(p.kind==='lookout'){const R=p.lookout||12,cx=Math.floor(p.x/20),cz=Math.floor(p.z/20);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(i*i+j*j<=R*R)s.seen[(cx+i)+','+(cz+j)]=1;const r=s.visit(p);if(r.done)B.dialog(p.name,r);this.save();return;}
  if(p.kind==='canoe'&&p.to){this.move(p.to[0],p.to[1],this.app.player.yaw);s.clock+=40;s.survey(p.to[0],p.to[1]);this.save();return;}
  if(op&&!resolved&&!s.has(p.id)&&s.target?.id===p.id){operate(this,p,op);return;}
  const r=s.visit(p,choice);
  if(r.recorded)this.save();
  if(r.done){
   if(p.id==='bell'){
    this.art.updateFirstFerry(0,s);
    B.close();
    this.app.audio?.lineSnap();
    this.save();return;
   }
   this.save();
  }
  B.dialog(p.name,r,i=>this.interact(p,i));
 }
 nearestPoint(){
  const a=this.app,p=a.player.position,s=this.state;
  if(a.player.mode==='ferry')return s.passage&&dist(p,s.passage.end)<5.5?{id:'ferry-land',name:'靠岸下船'}:null;
  if(['boat','deck'].includes(a.player.mode))return null;
  const phase=s.detention?.phase;
  if(phase==='held')return dist(p,this.art.holdingLatch)<2.4?this.art.holdingLatch:null;
  if(phase==='released'&&dist(p,this.art.holdingKit)<2&&Math.abs(p.y-this.art.holdingKit.y)<1.4)return this.art.holdingKit;
  const crisis=this.ferryCrisis;
  if(crisis){
   const {crate,signal}=crisis;
   if(a.player.mode==='swim'&&dist(p,crate)<1.9&&Math.abs(p.y+1-crate.y)<1.35)return crate;
   if(a.player.mode==='walk'&&dist(p,signal)<2.3&&Math.abs(p.y-signal.y)<1.6)return signal;
  }
  if(a.player.mode==='swim'&&p.y>-1.25){
   const deck=a.colliders.groundBoxAt(p.x,p.z,3,1);
   if(deck?.ferry)return {id:'ferry-climb',name:'爬上船'};
  }
  if(a.player.mode==='walk'&&!crisis){
   const deck=a.colliders.groundBoxAt(p.x,p.z,p.y+.12);
   if(deck?.ferry&&Math.abs(deck.top-p.y)<.16){
    const id=deck.ferry===this.art.ferrySlot?'harbor':deck.ferry===this.art.returnFerrySlot?'ferry_return':null;
    if(id&&(s.has('harbor')||s.target?.id===id))return this.art.points.find(site=>site.id===id);
   }
  }
  const anchor=s.anchorBack?[{id:'anchor-return',name:'沿绳返回',x:s.anchorBack.topX,z:s.anchorBack.topZ,y:this.art.ground(s.anchorBack.topX,s.anchorBack.topZ)}]:[];
  const arr=[...anchor,...this.harvest.near(p.x,p.z).map(c=>c.harvest),...this.art.points,...this.wild,...s.pieces.map(b=>({x:b.x,y:b.y,z:b.z,id:'piece'+b.uid,name:pieces.find(x=>x.id===b.id).name,building:b}))];
  const forwardX=-Math.sin(a.player.yaw),forwardZ=-Math.cos(a.player.yaw);
  let nearest=null,bestRank=Infinity;
  for(const item of arr){
   if(item.id==='harbor'&&crisis)continue;
   if(item.id==='ferry_return'&&!s.has('harbor'))continue;
   if(item.ending&&(s.ending!==item.ending||item.needs.some(id=>!s.has(id))))continue;
   if(item.kind==='gather'&&(s.cool[item.id]||0)>s.clock)continue;
   if(item.kind==='harvest'&&s.harvest?.[item.id]?.spent)continue;
   const d=dist(p,item),dy=Math.abs(p.y-item.y);
   if((item.vault||item.kind==='hoist')&&dy>1.8)continue;
   if(d>(item.creature?item.reach:3.5)||dy>(item.creature?item.reach:3.7))continue;
   if(item.chapter>=0&&!s.has(item.id)&&s.target?.id!==item.id&&(!item.surveyEarly||s.evidence?.[item.id]))continue;
   // Facing breaks proximity ties. Points directly underfoot remain easy to select.
   const forward=(item.x-p.x)*forwardX+(item.z-p.z)*forwardZ;
   const rank=d+.85*(d-forward)+(item.kind==='harvest'?.85:0)-(this.book.overlay.guide?.site?.id===item.id?5:s.target?.id===item.id?2.8:0)+(s.has(item.id)?1.6:0);
   if(rank<bestRank){bestRank=rank;nearest=item;}
  }
  return nearest?.id==='harbor'&&s.has('harbor')?{...nearest,name:'开渡船去白墙港'}:nearest;
 }
 collectionTime(point){
  if(point?.kind==='harvest')return .42;
  if(point?.kind==='gather'||point?.id==='rain_tank'&&this.state.has('rain_gate')
   ||point?.project==='east'&&[0,3].includes(point.stage)&&restored(this.state,'east'))return .65;
  return 0;
 }
 interactNearby(dt){
  const input=this.app.input;
  const point=this.nearest=this.nearestPoint();
  const down=input.down('KeyE');
  if(!down||this.collection?.id!==point?.id)this.collection=null;
  if(!point)return;
  const duration=this.collectionTime(point);
  const pressed=input.hit('KeyE');
  if(pressed){
   input.pressed.delete('KeyE');
   if(duration&&down)this.collection={id:point.id,elapsed:0,duration};
  }
  if(duration){
   const hold=this.collection;
   if(!hold)return;
   hold.elapsed+=dt;
   if(hold.elapsed<duration)return;
   hold.elapsed-=duration;
   const previous=this.state.harvest?.[point.id];
   this.interact(point);
   const result=this.state.harvest?.[point.id];
   if(point.kind!=='harvest'||!result||result===previous||result.spent)this.collection=null;
  }else{
   if(!pressed)return;
   this.interact(point);
  }
  this.nearest=this.nearestPoint();
  this.book.refresh();
 }
 before(dt){
  this.controls?.update(dt);this.harvest?.animate();
  if(!this.active||this.book.tab){this.collection=null;return;}
  const a=this.app,s=this.state,p=a.player,I=a.input;
  if(I.hit('Digit1'))this.book.feedback(this.use('berries'));if(I.hit('Digit2'))this.book.feedback(this.use('boiled_water'));
  if(I.hit('Digit3')&&!this.plan&&!a.freeCam&&p.mode!=='boat'&&s.detention?.phase!=='held'){
   const ids=Object.keys(weapons).filter(id=>s.bag[id]>0&&(s.wear?.[id]||0)<weapons[id].wear);
   if(ids.length){
    const current=equippedWeapon(s)?.id,next=ids[(ids.indexOf(current)+1)%ids.length];
    if(current!==next)this.use(next);
    else if(a.game.rod.equipped){a.game.cancelLine(true);a.game.rod.equip(false);}
   }
  }
  const fighting=this.encounter.update(Math.min(dt,.066));
  if(fighting){this.nearest=null;this.collection=null;}
  else if(this.plan){
   this.collection=null;
   if(I.hit('KeyT')){this.rotation+=I.down('ShiftLeft')?Math.PI/36:Math.PI/4;I.pressed.delete('KeyT');}
   const at=this.placement();this.placementMessage=at.err;
   if(this.preview&&this.previewId!==this.plan.id)this.clearPreview();
   if(!this.preview){this.preview=this.art.build({...at,id:this.plan.id,uid:0},true);this.previewId=this.plan.id;}
   this.art.positionBuild(this.preview,at,this.plan.id);
   if(I.hit('KeyE')){I.pressed.delete('KeyE');if(!at.err){const b=this.moving?s.relocate(this.moving,at):s.build(this.plan,at);if(typeof b==='string')this.book.feedback(b);else{if(this.moving)this.art.demolish(b);this.art.build(b);this.plan=null;this.save();}}}
   if(I.hit('KeyX'))this.plan=null;
   if(!this.plan){this.clearPreview();this.moving=null;this.placementMessage='';}
  }else this.interactNearby(dt);
  if(this.book.tab)return;
  const underwater=a.camera.position.y<(a.cameraWaterHeight??0)-.22;
  const airPocket=dist(p.position,{x:33,z:47})<2.1&&p.position.y>-3.8 || dist(p.position,{x:-29,z:2025})<2.7&&p.position.y>-4;
  // Survival and climate only run once the frame rate has settled, and a stalled frame counts as at most a quarter second:
  // the first shader compiles can stall for tens of seconds with the player still under the not-yet-queried water surface.
  this.settle=Math.min(1,(this.settle||0)+(dt<.1?dt:0));const simDt=this.settle>=1?Math.min(dt,.25):0;
  const moving=['KeyW','KeyA','KeyS','KeyD'].some(k=>I.down(k));
  s.tick(simDt,underwater&&!airPocket&&simDt>0,p.mode==='walk'&&(I.down('ShiftLeft')||I.down('ShiftRight'))&&moving);
  const camp=s.pieces.filter(b=>dist(b,p.position)<4&&Math.abs(b.y-p.position.y)<3);
  const floor=this.art.hutFloor,insideHut=Math.abs(p.position.x-floor.center.x)<floor.half.x
   &&Math.abs(p.position.z-floor.center.z)<floor.half.z&&Math.abs(p.position.y-floor.top)<1.4;
  this.rainSheltered=insideHut||camp.some(b=>['B02','B06','B17'].includes(b.id))||p.mode==='boat'&&p.camMode==='first';
  climate(s,simDt,{swimming:p.mode==='swim',rain:this.sea.conditions.rain>.16,hour:a.settings.timeOfDay,
   roof:this.rainSheltered,shade:this.rainSheltered,fire:camp.some(b=>['B04','B20'].includes(b.id))});
  if(s.stamina<1){I.keys.delete('ShiftLeft');I.keys.delete('ShiftRight');}
  if(s.air<25&&!this.lowAir){this.lowAir=true;this.book.feedback('氧气快没了。先浮上去，或顺着白绳找能换气的地方。');}
  if(s.air>50)this.lowAir=false;
  if(s.lampUntil&&s.clock>s.lampUntil){a.localLights.toggleFlashlight(false);s.lampUntil=0;}
  if(!s.health){if(s.passage)this.ferry.stop();if(this.encounter.point)this.encounter.finish('left');if(p.mode==='boat')p.leaveHelm();const c=s.camp||s.checkpoint||{x:-4,z:528};this.move(c.x,c.z);
   const night=s.lostNight(a.settings.timeOfDay);a.settings.timeOfDay=night.timeOfDay;
   this.book.feedback('你在营地醒来了。'+(night.spoiled?'身上的生肉和生鱼坏了。':''));}
  if(firstFerryActive(s)&&s.clock>=s.firstFerry.until)this.settleFerry('lost');
  this.timer+=dt;this.saveTimer+=dt;
  if(this.timer>.25){this.timer=0;s.survey(p.position.x,p.position.z);this.art.streamNear(p.position.x,p.position.z);this.trackPilotage();this.book.refresh();}
  if(this.saveTimer>4){this.saveTimer=0;this.save();}
  this.sea.update(dt);this.art.update(dt,s,p);this.fauna?.update(dt);this.threats.update(Math.min(dt,.066));
 }
}
