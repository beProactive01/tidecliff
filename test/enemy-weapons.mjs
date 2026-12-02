import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
import {Group,Scene,Vector3} from '../src/engine/index.js';
import {Encounter} from '../src/expedition/Encounter.js';
import {Threats} from '../src/expedition/Threats.js';
import {Voyage} from '../src/expedition/Voyage.js';
import {Vendor} from '../src/game/Vendor.js';
import {createWeaponModel} from '../src/player/WeaponModels.js';

function fight(weapon,range){
 const player={position:new Vector3(0,2,range),velocity:new Vector3(),mode:'walk',yaw:0,pitch:0};
 const game={state:new Voyage(),art:{ground:()=>2},app:{scene:new Scene(),player,colliders:{resolveCapsule:()=>false}},
  book:{close(){},feedback(){}},threats:{finish(){}},save(){}};
 const encounter=new Encounter(game),actor={id:'guard',kind:'raider',weapon,x:0,y:2,z:0,hx:0,hz:0};
 encounter.begin({fighter:'raider',actor,threat:true},0);
 const until=predicate=>{
  for(let i=0;i<500&&!predicate();i++)encounter.update(1/60);
  assert(predicate(),weapon+' never reached the expected state');
 };
 return {game,encounter,player,until};
}

const club=fight('club',2.65),spear=fight('spear',2.65);
club.encounter.update(1/60);spear.encounter.update(1/60);
assert.equal(club.encounter.phase,'chase');assert.equal(spear.encounter.phase,'windup');
spear.until(()=>spear.encounter.phase==='dash');
spear.player.position.x=.9;
spear.until(()=>spear.encounter.phase==='recover');
assert.equal(spear.game.state.health,100);assert.equal(spear.encounter.evaded,1);
const inLine=fight('spear',2.6);inLine.until(()=>inLine.encounter.phase==='recover');assert.equal(inLine.game.state.health,84);
const captain=fight('stone_sword',1.35);
captain.until(()=>captain.encounter.phase==='recover');
assert.equal(captain.encounter.hitsTaken,2);assert.equal(captain.game.state.health,74);

for(const response of ['stand','dodge','cover','leave']){
 const {encounter,player,until,game}=fight('bow',9);
 until(()=>!!encounter.enemyArrow);
 assert.equal(game.state.health,100,'launch alone cannot hurt the player');
 assert(encounter.enemyArrowMesh.visible);
 if(response==='dodge')player.position.x=1.3;
 if(response==='cover')game.app.colliders.resolveCapsule=p=>p.z>4&&p.z<4.7;
 if(response==='leave')player.mode='boat';
 until(()=>!encounter.enemyArrow);
 assert.equal(game.state.health,response==='stand'?83:100,response);
 assert.equal(encounter.enemyArrowMesh.visible,false,response);
}
const interrupted=fight('bow',8);
interrupted.until(()=>interrupted.encounter.phase==='windup');
interrupted.encounter.recoil=.24;
interrupted.encounter.update(1/60);
assert.equal(interrupted.encounter.phase,'recover');assert(!interrupted.encounter.enemyArrow);

const old=new Voyage({tier:5,clock:200,threats:{'fang-lookout':{wins:1,until:300}}});
const player={position:new Vector3(0,2,0),mode:'walk'};
const game={state:old,app:{scene:new Scene(),player,colliders:{resolveCapsule:()=>false}},art:{points:[],ground:()=>2},
 book:{feedback(){}},encounter:{point:null,clearLine:()=>false},save(){}};
const threats=new Threats(game),humans=threats.actors.filter(a=>a.kind==='raider');
assert.equal(humans.length,7);assert.deepEqual(new Set(humans.map(a=>a.weapon)),new Set(['club','spear','stone_sword','bow']));
const guard=humans.find(a=>a.id==='fang-lookout'),archer=humans.find(a=>a.weapon==='bow');
guard.obj=new Group();threats.update(.02);assert.equal(guard.obj.visible,false);
old.clock=301;player.position.set(guard.x,2,guard.z);for(const a of threats.actors)a.obj??=new Group();
threats.update(.02);assert.equal(guard.obj.visible,false,'camping at the spawn must not resurrect a guard');
player.position.set(9999,2,9999);threats.update(.02);assert.equal(old.threats[guard.id].until,-1);
threats.finish(guard,'won');assert.equal(old.bag.trip_food,1);assert(!old.bag.old_cloth);
threats.finish(archer,'won');assert.equal(old.bag.bow,1);assert.equal(old.bag.arrow,6);
threats.finish(archer,'won');assert.equal(old.bag.bow,1);assert.equal(old.bag.arrow,6);
const restored=new Voyage(JSON.parse(JSON.stringify(old)));
assert.deepEqual(restored.threats,old.threats);
for(const id of ['fang-scout','fang-guard'])threats.finish(humans.find(a=>a.id===id),'won');
assert.match(threats.claim(),/打开营地物资箱/);assert.match(threats.claim(),/已经取过/);

// Weapons survive the asynchronous replacement of the stand-in by the animated character.
const bytes=await readFile(new URL('../public/models/characters/joe.glb',import.meta.url));
const rig=parseGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
for(const id of ['club','spear','stone_sword','bow']){
 const vendor=new Vendor({name:id,position:new Vector3()}),weapon=createWeaponModel(id);
 vendor.equip(id,weapon);const skin=new Group();
 vendor.setModel(skin);assert.equal(weapon.parent,skin);
 const hand=new Vector3(.3,1.3,.58);
 vendor.character={nodeWorld(name,out){assert.equal(name,id==='bow'?'Bip01 L Hand':'Bip01 R Hand');assert(rig.nodes.some(j=>j.name===name));return out.copy(hand);}};
 vendor.combatPose={loaded:false};vendor.poseWeapon(.9,.2);
 assert.deepEqual(weapon.position.toArray(),hand.toArray());
 if(id==='bow')assert.equal(weapon.userData.projectile.visible,false);
}
console.log('Seven regional guards, four attack patterns, bow travel and cover, rig hand sockets, cooldowns, legacy save and first-win loot passed.');

// Run the actual Rocketbox skeleton and IK on CPU. Only the GPU upload is bypassed.
const {SkinnedModel}=await import('../src/engine/render/Skinning.js');
const {StorageBuffer}=await import('../src/engine/gpu/Texture.js');
const {gripCenter}=await import('../src/player/GripPose.js');
const write=StorageBuffer.prototype.write;
StorageBuffer.prototype.write=()=>{};
try{
 for(const id of ['bow','spear','club','stone_sword']){
  const v=new Vendor({name:id,position:new Vector3()}),model=createWeaponModel(id);
  v.equip(id,model);
  const skin=new SkinnedModel(rig);skin.play('idle_neutral_01');skin.update(.01);
  v.character=skin;v.clips={idle:'idle_neutral_01'};v.setModel(skin.group);
  for(const [name,windup,attack] of [['ready',0,0],['windup',.97,0],['hit',0,.97]]){
   v.combatPose={windup,attack,loaded:name!=='hit'};
   for(let frame=0;frame<12;frame++)v.update(1/60,new Vector3(0,0,3));
   const main=id==='bow'?0:1;
   const palm=gripCenter(skin,v.gripHands[main],new Vector3());
   assert(palm.distanceTo(model.position)<.001,id+' main grip');
   if(id==='bow'&&name==='hit'||id==='club'||id==='stone_sword')continue;
   const off=gripCenter(skin,v.gripHands[1-main],new Vector3(),id==='bow');
   const desired=v.weaponSupport.clone().sub(v.weaponGrip).add(model.position);
   const gap=off.distanceTo(desired);
   console.log(id,name,'support error (cm)',(100*gap).toFixed(2));
   assert(gap<.015,id+' '+name+' second hand misses contact by '+gap);
  }
  if(id==='bow'||id==='spear'){
   let peak=0;
   for(let f=0;f<90;f++){
    const windup=f<60?Math.sin(f*Math.PI/118):0,attack=f<60?0:Math.sin((f-60)*Math.PI/29);
    v.combatPose={windup,attack,loaded:f<60};v.update(1/60,new Vector3(0,0,4));
    if(f<2||id==='bow'&&f>=60)continue;
    const secondary=gripCenter(skin,v.gripHands[id==='bow'?1:0],new Vector3(),id==='bow');
    const aim=v.weaponSupport.clone().sub(v.weaponGrip).add(model.position);
    peak=Math.max(peak,secondary.distanceTo(aim));
   }
   console.log(id,'moving second-hand contact error (cm)',(peak*100).toFixed(2));
   assert(peak<.02,id+' loses contact while moving');
  }

 }
}finally{StorageBuffer.prototype.write=write;}
