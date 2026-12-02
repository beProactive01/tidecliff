import assert from 'node:assert/strict';
import {Voyage,pieces} from '../src/expedition/Voyage.js';
import {placement,restoreCampSupports,restoreHutBed,storeItem,drawWater,climate} from '../src/expedition/Camp.js';
import {apparatus,operationFor,turnDial} from '../src/expedition/FieldOperations.js';
import {sites,route} from '../src/expedition/Route.js';
import {restored,surveySites,projects} from '../src/expedition/CoastalSurvey.js';
import {advanceDistant,finishChase} from '../src/expedition/Ecology.js';
const defs=new Map(pieces.map(p=>[p.id,p]));
const world={ground:()=>2,objects:[],points:[],player:{x:15,y:2,z:0,yaw:0}};
const testPose=(id,x,z,yaw=0)=>placement(defs.get(id),{x,z,yaw},world,defs);
const camp=new Voyage({tier:5,bag:{driftwood:50,rope:30,old_cloth:5}});
const tent=camp.build(defs.get('B02'),testPose('B02',0,0));world.objects=camp.pieces;
assert(testPose('B05',1,0,.31).err);assert(testPose('B17',7,7).err);assert(testPose('B02',15,0).err);
assert(testPose('B26',8,0).err);assert(testPose('B25',8,0).err);assert(!testPose('B25',-70,-194).err);
assert(testPose('B31',-2,-7).err);assert(testPose('B28',-20,-7).err);
const before=JSON.stringify(camp.bag);tent.locked=true;assert.notEqual(camp.remove(tent),true);
tent.locked=false;assert.equal(camp.relocate(tent,testPose('B02',7,7)),tent);assert.equal(JSON.stringify(camp.bag),before);
assert.equal(camp.remove(tent),true);const after=JSON.stringify(camp.bag);assert.notEqual(camp.remove(tent),true);assert.equal(JSON.stringify(camp.bag),after);
const box={id:'B36',stock:{}};for(let i=0;i<15;i++)storeItem(camp,box,'driftwood');assert.equal(box.stock.driftwood,12);
camp.bag.gearbox=1;storeItem(camp,box,'gearbox');assert.equal(camp.bag.gearbox,1);
const filter={id:'B22'},cistern={id:'B23'};camp.pieces.push(cistern);camp.bag.raw_water=8;camp.bag.filter_core=1;
for(let i=0;i<8;i++)drawWater(camp,filter);assert.equal(camp.bag.boiled_water,6);assert.equal(camp.bag.raw_water,2);
climate(camp,50,{swimming:false,rain:true,hour:2,roof:false,fire:false});assert(camp.wet>0);
for(let i=0;i<4;i++)drawWater(camp,cistern);assert.equal(camp.bag.boiled_water,8);
const reloaded=new Voyage(JSON.parse(JSON.stringify(camp)));assert.equal(reloaded.bag.boiled_water,8);
for(const key of ['barge','salt_aid','pump','west_vane','east_drum']){
 const s=new Voyage(),job=apparatus(s,key);assert(!job.ready);turnDial(s,key,0);
 const r=new Voyage(JSON.parse(JSON.stringify(s))),current=apparatus(r,key);
 assert.deepEqual(current.values,job.values);
 current.target.forEach((v,i)=>{while(current.values[i]!==v)turnDial(r,key,i);});assert(apparatus(r,key).ready);
}
assert.equal(operationFor(sites.find(p=>p.id==='salt_aid'&&p.alternate)),'barge');
const evidence=new Voyage({step:route.findIndex(p=>p.id==='camp')});
const cave=sites.find(p=>p.id==='cave');assert(evidence.visit(cave).recorded);assert.equal(evidence.tier,0);assert(!evidence.has('cave'));
evidence.pieces=[{id:'B02'},{id:'B04'}];evidence.visit(evidence.target);assert.equal(evidence.target.id,'harbor_lamp');assert(evidence.has('cave'));
for(const project of projects){
 const s=new Voyage({bag:{reinforced_rope:1,fixing_pin:2,rope:1,carpentry_wood:2,old_cloth:2}});
 const stages=surveySites.filter(p=>p.project===project.id);assert(!s.visit(stages.at(-1)).done);
 for(const p of stages)assert(s.visit(p).done);assert(restored(s,project.id));assert.equal(s.bag.trip_food,2);
 s.visit(stages.at(-1));assert.equal(s.bag.trip_food,2);
}
const hunters=new Voyage({populations:{},clock:90});
const cat={serial:'P',id:1,region:'谷',hx:100,hz:110,phase:1},prey={...cat,serial:'Q',id:2};
const advance=()=>advanceDistant(hunters,[cat,prey],new Map([[1,2]]),new Set(),13,{x:0,z:0});
advance();hunters.clock+=90;advance();assert(hunters.populations.Q>hunters.clock);const until=hunters.populations.Q;
hunters.clock+=1;advance();assert.equal(hunters.populations.Q,until);
finishChase(hunters,cat,prey,false);assert.equal(hunters.populations.Q,until);
console.log('Placement, water conservation, identity, field evidence, island repairs and offscreen population recovery passed.');
const {Encounter}=await import('../src/expedition/Encounter.js');
{
 const species=29;
 const state=new Voyage(),pos={x:0,y:0,z:0};
 const game={state,app:{player:{position:pos},colliders:{resolveCapsule:()=>false}},art:{ground:()=>0},book:{close(){},feedback(){}},save(){}};
 const encounter=new Encounter(game),actor={id:species,x:4,z:0,hx:4,hz:0,y:0,serial:'test-'+species};
 encounter.begin({actor,species,boss:true},2);
 for(let i=0;i<240&&encounter.point;i++){
  if(encounter.phase==='dash')pos.z=3.4;
  encounter.update(1/30);
 }
 assert.equal(encounter.point,null);assert.equal(state.health,100);assert(state.has('encounter-'+actor.serial));
}
{
 const {detain,releaseDetention,reclaimKit}=await import('../src/expedition/Detention.js');
 const state=new Voyage({bag:{spear:1,zhou_letter:1},weaponSlot:null}),pos={x:1.1,y:0,z:0};
 const input={pressed:new Set(),hit(code){return this.pressed.has(code);},down:()=>false};
 const player={position:pos,mode:'walk',yaw:Math.PI/2,pitch:0};
 const game={state,app:{player,input,colliders:{resolveCapsule:()=>false}},art:{ground:()=>0},book:{close(){},feedback(){}},enterDetention(){detain(state);},save(){}};
 const encounter=new Encounter(game),zhou={id:'zhou',x:0,y:0,z:0};
 encounter.begin(zhou,1);
 input.pressed.add('Mouse0');encounter.update(.02);input.pressed.clear();
 for(let i=0;i<11;i++)encounter.update(1/60);
 assert.equal(encounter.hp,69);assert.equal(encounter.phase,'windup');assert.equal(state.health,100);
 // A swing facing away misses even while standing right beside the opponent.
 for(let i=0;i<24;i++)encounter.update(1/60);
 const before=encounter.hp;player.yaw=-Math.PI/2;input.pressed.add('Mouse0');encounter.update(.02);input.pressed.clear();
 for(let i=0;i<11;i++)encounter.update(1/60);
 assert.equal(encounter.hp,before);
 for(let i=0;i<240&&encounter.point;i++)encounter.update(1/30);
 assert.equal(state.health,58);assert.equal(state.detention.phase,'held');
 assert.equal(state.bag.spear,0);assert.equal(state.bag.zhou_letter,1);
 const restored=new Voyage(JSON.parse(JSON.stringify(state)));
 assert(releaseDetention(restored,false));assert.equal(restored.bag.spear,0);
 assert(reclaimKit(restored));assert.equal(restored.bag.spear,1);assert(!reclaimKit(restored));
 assert(releaseDetention(state,true));assert.equal(state.bag.spear,1);
}
{
 const state=new Voyage(),p={x:0,y:0,z:0};
 const input={hit:()=>false,down:()=>true};
 const game={state,app:{player:{position:p,yaw:-Math.PI/2},input,colliders:{resolveCapsule:()=>false}},art:{ground:()=>0},book:{close(){},feedback(){}},save(){}};
 // Moving off a committed charge physically avoids it. Holding a lateral key in place does not.
 for(const move of [true,false]){
  input.down=key=>!move&&key==='KeyA';p.x=p.z=0;state.health=100;
  const encounter=new Encounter(game),actor={id:44,x:4,z:0,hx:4,hz:0,y:0,serial:'boar'};
  encounter.begin({actor,species:44,boss:true},0);
  for(let i=0;i<72;i++){
   if(encounter.phase==='dash'&&move)p.z=2.5;
   encounter.update(1/60);
  }
  assert.equal(state.health,move?100:82);
 }
}
const {kedgeTarget,channel}=await import('../src/expedition/Pilotage.js');
const k=kedgeTarget(0,0,{heightAt:(x,z)=>.4-z*.18});assert(k&&k.z>10&&k.distance<=38);
assert.equal(kedgeTarget(0,0,{heightAt:()=>-4}),null);assert(channel.length>=4);
console.log('Both territory encounters allow evasion, and the shore winch only picks reachable deeper water.');

const {shoreActivity}=await import('../src/expedition/Ecology.js');
assert.notEqual(shoreActivity(54,-.35),shoreActivity(54,.35));assert.equal(shoreActivity(45,.40),null);

const previous=new Voyage({known:{'wild-2':'鱼　旧记录',wreck:'信'},observations:{'wild-2':[]},
 journal:[{title:'鱼',text:'旧记录'},{title:'邮筒',text:'信'}]});
assert.deepEqual(previous.journal,[{title:'邮筒',text:'信'}]);
assert.deepEqual(previous.known,{wreck:'信'});assert.equal(previous.observations,undefined);
assert(!sites.some(p=>p.id.startsWith('watch-')));
const drift={id:'first-drift',x:-4,z:532,gift:{driftwood:4},regrow:820};
assert.equal(previous.explored(drift.x,drift.z),false);
previous.survey(drift.x,drift.z);
assert(previous.explored(drift.x,drift.z));assert(!previous.explored(1242,785));
previous.gather(drift);assert.match(previous.resourceStatus(drift),/分钟后再来/);
previous.clock+=820;assert.equal(previous.resourceStatus(drift),'');

// The independent tool route opens the same physical gate as the coastal crank.
{
 const {headlandEncounter,headlandSites}=await import('../src/expedition/Headland.js');
 const gate=headlandSites.find(p=>p.id==='headland-door'),s=new Voyage({bag:{axe:1},stamina:18});
 let choices,choose;
 const game={state:s,app:{player:{}},save(){},art:{update(){},streamNear(){}},
  book:{dialog(name,view,onPick){choices=view.choices;choose=onPick;},feedback(){},close(){}}};
 headlandEncounter(game,gate);assert.deepEqual(choices,['离开','用石斧砍断树根']);
 choose(1);assert(s.has('headland-open'));assert.equal(s.wear.axe,1);assert.equal(s.stamina,12);
 const camp=headlandSites.find(p=>p.id==='headland-camp');
 s.transfer({depth_spool:1});headlandEncounter(game,camp);headlandEncounter(game,camp);
 assert.equal(s.bag.sounding_lead,1);assert.equal(s.bag.depth_spool,0);
}

const hut={...world,objects:[],hutFloor:{center:{x:0,z:0},top:2.8,half:{x:2.18,z:1.92},postEnds:[{x:0,z:.705,yaw:0}]},
 hutWalls:[{center:{x:0,z:-1.65},half:{x:2,z:.07},rotY:0}]};
const bedPose=(x,z,yaw)=>placement(defs.get('B01'),{x,z,yaw},hut,defs);
assert.equal(bedPose(0,0,0).y,hut.hutFloor.top+.02);
assert.equal(bedPose(0,0,Math.PI/2).y,hut.hutFloor.top);
assert.equal(bedPose(0,0,0).err,'');
assert(bedPose(0,-.7,0).err,'bed clipping the rear wall');
assert(bedPose(1.6,0,Math.PI/2).err,'rotated bed hanging off floor');
assert.equal(bedPose(8,0,0).y,2,'beach remains at terrain height');
const savedMat={id:'B01',x:0,z:0,y:hut.hutFloor.top,yaw:0},matSize=defs.get('B01').size;
restoreHutBed(savedMat,hut.hutFloor,matSize);
assert.equal(savedMat.y,bedPose(0,0,0).y);
restoreHutBed(savedMat,hut.hutFloor,matSize);
assert.equal(savedMat.y,bedPose(0,0,0).y,'reload must not add height again');
for(const keep of [{...savedMat,x:8,y:2},{...savedMat,support:7,y:3.2}]){
 const before=keep.y;restoreHutBed(keep,hut.hutFloor,matSize);assert.equal(keep.y,before);
}

// A small item beside a triangular deck must remain on the sand. A legacy stack still
// resting on an empty corner is pulled onto the triangular plank and follows the new top.
{
 const platform={id:'B13',uid:101,x:0,z:0,y:2,yaw:Math.PI/2};
 const on=(x,z)=>placement(defs.get('B05'),{x,z,yaw:0},{...world,objects:[platform]},defs);
 assert.equal(on(-.86,-.85).support,undefined);
 const centered=on(.67,0);assert.equal(centered.support,platform.uid);
 assert.equal(centered.y,platform.y+defs.get('B13').size[1]+.065);
 const old={id:'B05',uid:85,x:-.86,z:-.85,yaw:0,y:2.16,support:101};
 restoreCampSupports([old,platform],defs);
 assert.equal(on(old.x,old.z).support,101);assert.equal(old.y,centered.y);
 const once={...old};restoreCampSupports([old,platform],defs);assert.deepEqual(old,once);
}

// Rooted items from old saves follow a reshaped world. Boats keep their waterline and
// support-relative children are solved only after their parent has returned to the ground.
{
 const base={id:'B03',uid:7,x:8,z:0,y:8,yaw:0};
 const chest={id:'B05',uid:9,x:8,z:0,y:8.24,yaw:0,support:7};
 const boat={id:'B31',uid:11,x:99,z:0,y:1,yaw:0};
 const floorBed={id:'B01',uid:12,x:0,z:0,y:4,yaw:0};
 restoreCampSupports([chest,base,boat,floorBed],defs,{ground:(x,z)=>x===99?-8:2,hutFloor:hut.hutFloor});
 assert.equal(base.y,2);assert.equal(chest.y,2+.24+.065);assert.equal(boat.y,-.15);
 assert.equal(floorBed.y,hut.hutFloor.top+.02);
}
