import assert from 'node:assert/strict';
import {Group,Vector3} from '../src/engine/index.js';
import {Colliders} from '../src/world/Colliders.js';
import {Voyage} from '../src/expedition/Voyage.js';
import {Encounter} from '../src/expedition/Encounter.js';
import {Fieldwork} from '../src/expedition/Fieldwork.js';
import {weapons} from '../src/expedition/Weapons.js';

function fixture(weapon,water=false){
 const state=new Voyage({bag:{[weapon]:1,arrow:3},weaponSlot:weapon,populations:{}});
 const input={enabled:true,pressed:new Set(),hit(code){return this.pressed.has(code);},down(){return false;}};
 const player={position:{x:0,y:water?-3:0,z:0},yaw:0,pitch:0,mode:water?'swim':'walk'};
 const groups=[{offset:0,count:1,surveyId:0}];
 const fish={activeGroups:groups,pos:[0,-3,-5],size:[.5],panic:[0],populationKey:i=>'fish-'+i,
  unavailable(i){return state.populations[this.populationKey(i)]>state.clock;}};
 const feedback=[];
 const app={player,input,colliders:new Colliders(),reef:{fish,floorHeightAt:()=>-12},game:{rod:{equipped:false}}};
 const game={app,state,wild:[],art:{ground:()=>water?-12:0},book:{close(){},feedback:s=>feedback.push(s)},save(){}};
 const encounter=new Encounter(game);game.encounter=encounter;
 const field=Object.assign(Object.create(Fieldwork.prototype),{game,app,actor:[]});
 game.fauna=field;
 const tick=(n=1)=>{for(let i=0;i<n;i++){encounter.update(1/60);input.pressed.clear();}};
 const click=()=>{input.pressed.add('Mouse0');tick();};
 const aim=(x,y,z)=>{const p=player.position,dx=x-p.x,dz=z-p.z;player.yaw=Math.atan2(-dx,-dz);
  player.pitch=Math.atan2(y-p.y-(water?.162:1.62),Math.hypot(dx,dz));};
 function prey(id,z,x=0){
  const actor={id,x,y:0,z,serial:'wild'+id,present:true,obj:{visible:true,position:{x,y:0,z}}};
  field.actor.push(actor);return actor;
 }
 return {app,game,state,player,input,field,encounter,fish,feedback,tick,click,aim,prey};
}

for(const id of ['club','spear','stone_sword']){
 const t=fixture(id),w=weapons[id];
 const actor={x:0,y:0,z:-1.35,serial:'test',id:44};
 t.encounter.begin({actor,boss:true,species:44},0);
 const before=t.encounter.hp;
 t.aim(0,.70,-1.35);t.click();t.tick(10);
 assert.equal(t.encounter.hp,before-w.damage,id);
 assert.equal(t.state.stamina,100-w.stamina);assert.equal(t.state.wear[id],1);
 t.click();assert.equal(t.state.stamina,100-w.stamina);
}
{
 const t=fixture('club'),a=t.prey(43,-1.3);
 t.aim(0,.25,1.3);t.click();t.tick(12);
 assert(a.obj.visible);assert.equal(t.state.wear?.club??0,0);assert.equal(t.state.stamina,90);
 t.tick(30);t.aim(0,.25,-1.3);
 t.app.colliders.addBox(new Vector3(0,1,-.65),new Vector3(1,1,.015));
 t.click();t.tick(12);assert(a.obj.visible);assert.equal(t.state.bag.meat??0,0);
}
{
 const t=fixture('bow'),a=t.prey(43,-11);t.aim(0,.25,-11);
 t.app.game.rod.equipped=true;t.click();assert.equal(t.state.bag.arrow,3);
 t.app.game.rod.equipped=false;
 t.app.colliders.addBox(new Vector3(0,1.1,-4.33),new Vector3(1.4,1.1,.012));
 t.click();assert.equal(t.state.bag.arrow,2);assert.equal(t.state.wear.bow,1);assert(a.obj.visible);
 assert(t.encounter.pose.shotDistance<4.34);assert.equal(t.encounter.pose.shot,1);
 t.tick(65);t.click();assert.equal(t.state.bag.arrow,2); // 1.10 s < 1.16 s
 t.tick(5);t.app.colliders=new Colliders();t.click();
 assert(!a.obj.visible);assert.equal(t.state.bag.arrow,1);assert.equal(t.state.bag.meat,2);
 t.field.hitPrey({actor:a,key:a.serial},100);assert.equal(t.state.bag.meat,2);
 t.tick(70);t.click();assert.equal(t.state.bag.arrow,0);
 t.tick(70);const stamina=t.state.stamina;t.click();assert.equal(t.state.stamina,stamina);
 assert.equal(t.encounter.pose.shot,3);assert.match(t.feedback.at(-1),/箭用完/);
}
{
 const t=fixture('speargun',true);t.aim(0,-3,-5);t.click();
 assert.equal(t.state.bag.fish_raw,1);assert.equal(t.state.wear.speargun,1);assert.equal(t.state.bag.arrow,3);
 t.field.hitPrey({index:0,key:'fish-0',species:0},100);assert.equal(t.state.bag.fish_raw,1);
 t.tick(128);t.click();assert.equal(t.encounter.pose.shot,1); // 2.15 s < 2.2 s
 t.tick(4);t.click();assert.equal(t.encounter.pose.shot,2);assert.equal(t.state.wear.speargun,2);
 assert.equal(t.state.bag.fish_raw,1);assert.equal(new Voyage(JSON.parse(JSON.stringify(t.state))).populations['fish-0'],2880);
}
{
 const t=fixture('bow');t.prey(43,-12);t.aim(0,.25,-12);
 t.game.art.ground=(x,z)=>z<-4&&z>-5?3:0;t.click();assert.equal(t.state.bag.meat??0,0);
 t.tick(72);t.game.art.ground=()=>0;t.prey(45,-26);t.player.yaw=Math.PI;t.click();
 assert.equal(t.state.bag.meat??0,0);
}
{
 const t=fixture('bow'),far=t.prey(45,-25);
 t.aim(0,.8,-25);t.click();assert.equal(far.huntHp,undefined);assert.equal(t.encounter.pose.shotDistance,weapons.bow.range);
 t.tick(72);const near=t.prey(44,-8);t.aim(0,.62,-8);t.click();
 assert.equal(near.huntHp,10);assert.equal(t.state.bag.meat??0,0);
 t.tick(72);t.click();assert.equal(t.state.bag.meat,2);assert(!near.obj.visible);
}
for(const [id,water] of [['club',true],['stone_sword',true],['bow',true],['speargun',false]]){
 const t=fixture(id,water);t.click();assert.equal(t.state.stamina,100);
 assert.equal(t.encounter.pose.shot,0);assert.equal(t.state.bag.arrow,3);assert(t.feedback.length);
}
{
 const t=fixture('spear',true);
 t.state.wear={spear:16};t.click();assert.equal(t.state.stamina,100);assert.match(t.feedback.at(-1),/养护/);
 t.state.wear.spear=0;t.state.stamina=0;t.click();assert.equal(t.encounter.swing,0);assert.match(t.feedback.at(-1),/体力/);
 t.state.stamina=100;t.fish.pos=[0,-3,-1.5];t.aim(0,-3,-1.5);t.click();t.tick(12);
 assert.equal(t.state.bag.fish_raw,1);assert.equal(t.state.wear.spear,1);
}
{
 const t=fixture('bow'),a={x:0,y:0,z:-19,hx:0,hz:-19,kind:'raider',id:'patrol',label:'巡守',obj:new Group()};
 t.game.threats={actors:[a]};t.aim(0,1.1,-19);t.click();
 assert.equal(t.encounter.point.actor,a);assert.equal(t.encounter.hp,t.encounter.spec.hp-weapons.bow.damage);
 assert(t.encounter.leash>=19);t.tick();assert(t.encounter.point);
}
console.log('Five equipped weapons, encounter entry, aim, terrain/walls, cooldowns, ammo, wear and single harvest passed.');
