import {createProjectileModel} from '../player/WeaponModels.js';
import {equippedWeapon} from './Weapons.js';
import {resolveWeaponHit} from './WeaponHit.js';
import {ledAway} from './SaltRescue.js';
const specs={
 zhou:{name:'老周',hp:100,speed:1.9,reach:2.2,windup:.45,dash:5,burst:.24,recovery:.62,radius:.4,contact:.86,damage:14,leash:8.5},
 raider:{name:'礁牙巡守',hp:82,speed:2.6,reach:2.3,windup:.38,dash:5.6,burst:.28,recovery:.57,radius:.4,contact:.92,damage:13,leash:17},
 boar:{name:'野猪',hp:94,speed:2.35,reach:5.3,windup:.52,dash:7.9,burst:.66,recovery:.85,radius:.54,contact:1,damage:18,leash:16},
 crocodile:{name:'红树林鳄',hp:126,speed:1.5,reach:3.8,windup:.47,dash:6.8,burst:.50,recovery:1.15,radius:.63,contact:1.2,damage:23,leash:13},
 shark:{name:'灰鳍鲨',hp:114,speed:2.5,reach:6.5,windup:.67,dash:8.1,burst:.77,recovery:1.05,radius:.55,contact:1.3,damage:24,leash:28,water:true},
 squid:{name:'沉船巨鱿',hp:1,speed:1.35,reach:5.2,windup:.72,dash:3.4,burst:.78,recovery:1.05,radius:.4,contact:1.1,damage:9,leash:12,water:true},
};
const armedRaiders={
 club:{...specs.raider,hp:65,reach:1.85,contact:1.18,windup:.68,dash:2.8,burst:.24,recovery:.92,damage:10},
 spear:{...specs.raider,hp:82,reach:3.55,contact:2.13,windup:.64,dash:4.25,burst:.33,recovery:1.04,damage:16},
 stone_sword:{...specs.raider,hp:90,reach:2.15,contact:1.48,windup:.52,dash:4,burst:.23,recovery:.98,damage:13},
 bow:{...specs.raider,hp:70,reach:13,windup:1.05,recovery:1.48,damage:17,leash:23},
};
const fists={id:null,name:'徒手',kind:'melee',medium:'both',damage:31,range:1.63,stamina:12,cooldown:.52};
const SWING_TIP=.16;
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const planar=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export class Encounter{
 constructor(game){
  this.game=game;this.swing=0;this.hitFlash=0;this.hurtFlash=0;this.guard=0;this.cooldown=0;this.shot=0;this.shotDistance=0;
 }
 get target(){
  if(!this.point)return null;
  return {name:this.point.label||this.spec.name,hp:Math.ceil(100*this.hp/this.spec.hp),canFight:this.kind!=='squid'};
 }
 get pose(){
  const w=this.swing?this.swingWeapon:equippedWeapon(this.game.state);
  return {swing:this.swing,guard:this.guard,spear:w?.id==='spear',weapon:w?.id??null,duration:this.swingDuration||.52,cooldown:this.cooldown,shot:this.shot,shotDistance:this.shotDistance};
 }
 begin(point,choice,initiated=false){
  if(this.point)return;
  const {book,app}=this.game,p=app.player;
  this.point=point;this.choice=choice;
  this.kind=point.fighter||(point.boss?(point.species===29?'squid':'boar'):'zhou');
  this.enemyWeapon=this.kind==='raider'?(point.actor?.weapon||'club'):null;
  this.spec=point.saltRescue?{...specs.boar,leash:42}:armedRaiders[this.enemyWeapon]||specs[this.kind];
  const a=point.actor||point;
  this.home={x:a.hx??a.x,y:a.y,z:a.hz??a.z};
  this.leash=point.threat?Math.max(this.spec.leash,planar(this.home,p.position)+3):this.spec.leash;
  this.enemy={x:a.x,y:a.y,z:a.z,yaw:Math.atan2(p.position.x-a.x,p.position.z-a.z)};
  this.hp=this.spec.hp;this.hitsTaken=0;this.evaded=0;this.recoil=0;
  if(!initiated)this.swing=0;
  this.guard=0;this.hitFlash=0;
  this.setPhase('chase');
  book.close();
  if(this.kind==='squid')book.feedback('大鱿鱼挡住了路。顺着白绳往回游。');
 }
 setPhase(phase){this.phase=phase;this.age=0;this.touched=false;}
 clearLine(from,to,liftFrom=.8,liftTo=.8){
  if(Math.abs(from.y-to.y)>2.3)return false;
  const {app,art}=this.game,steps=Math.ceil(planar(from,to)/.42);
  for(let j=1;j<steps;j++){
   const t=j/steps,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
   const y=from.y+liftFrom+(to.y+liftTo-from.y-liftFrom)*t;
   if(art.ground(x,z)>y||app.colliders.resolveCapsule({x,y,z},.075,.12,0))return false;
  }
  return true;
 }
 resolvePlayer(p){
  if(!this.point||this.spec.water||Math.abs(p.y-this.enemy.y)>1.2)return;
  const e=this.enemy,dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),radius=this.spec.radius+.27;
  if(d>=radius)return;
  const x=d>1e-4?dx/d:-Math.sin(e.yaw),z=d>1e-4?dz/d:-Math.cos(e.yaw);
  p.x=e.x+x*radius;p.z=e.z+z*radius;
 }
 moveEnemy(yaw,speed,dt,targetY){
  const {app,art}=this.game,e=this.enemy,c=this.spec;
  const next={x:e.x+Math.sin(yaw)*speed*dt,y:e.y,z:e.z+Math.cos(yaw)*speed*dt};
  const terrain=art.ground(next.x,next.z);
  if(c.water){
   const surface=(app.player.waterMean??0)-.65;
   if(terrain>surface-1)return false;
   const desired=clamp(targetY,terrain+.50,surface);
   next.y+=clamp(desired-e.y,-dt*speed*.75,dt*speed*.75);
  }else{
   const walkable=app.colliders.groundHeightAt?.(next.x,next.z,e.y+.38)??-Infinity;
   next.y=Math.max(terrain,walkable);
   if(next.y-e.y>.43||e.y-next.y>.8)return false;
  }
  if(app.colliders.resolveCapsule(next,c.radius,c.water?1:1.6,.28)&&planar(next,e)<.01)return false;
  Object.assign(e,next);
  return true;
 }
 *targets(weapon){
  const {app,state,fauna,threats}=this.game,water=app.player.mode==='swim';
  if(this.point){
   if(this.kind!=='squid')yield this.enemyTarget(this.enemy,this.spec,this.point);
   return;
  }
  for(const actor of threats?.actors||[]){
   if(!actor.obj?.visible||!!actor.water!==water||state.clock<(actor.cool||0)||(state.threats?.[actor.id]?.until??-1)>=0)continue;
   if(specs[actor.kind])yield this.enemyTarget(actor,specs[actor.kind],{actor,fighter:actor.kind,label:actor.label,threat:true});
  }
  if(fauna)yield* fauna.huntTargets(water,weapon.range);
 }
 enemyTarget(p,spec,point){
  const lift=spec.water?.12:point.fighter==='raider'||point.personActor||point===this.point&&this.kind==='zhou'?1.1:.70;
  return {x:p.x,y:p.y+lift,z:p.z,radius:spec.radius+.15,point};
 }
 impact(weapon){
  const {state,app,fauna}=this.game;
  const result=resolveWeaponHit(this.game,weapon,this.targets(weapon));
  if(weapon.kind==='ranged'){this.shot++;this.shotDistance=result.distance;}
  const target=result.target;
  if(!target)return;
  if(weapon.kind==='melee'&&weapon.id){
   if(equippedWeapon(state)?.id!==weapon.id||!state.workTool(weapon.id))return;
  }
  this.hitFlash=.19;
  app.audio?.meleeImpact?.(target,false);
  if(target.point){
   if(!this.point)this.begin(target.point,0,true);
   this.hp=Math.max(0,this.hp-(!weapon.id&&this.spec.water?20:weapon.damage));
   this.recoil=.24;this.hitFlash=.19;
  }else fauna.hitPrey(target,weapon.damage);
 }
 startAttack(){
  const {state,app,book}=this.game;
  if(this.cooldown>0||this.swing||this.guard>.5||this.point&&this.kind==='squid')return false;
  const weapon=equippedWeapon(state)||(this.point?fists:null);
  if(!weapon||!this.point&&app.game?.rod?.equipped)return false;
  const water=app.player.mode==='swim';
  if(weapon.medium==='land'&&water||weapon.medium==='water'&&!water){
   book.feedback(weapon.name+(water?'要上岸才能用。':'要下水才能用。'));return false;
  }
  if(weapon.id&&(state.wear?.[weapon.id]||0)>=weapon.wear){book.feedback(weapon.name+'需要养护。');return false;}
  if(weapon.ammo&&!(state.bag[weapon.ammo]>0)){book.feedback('箭用完了，可在制作页补做。');return false;}
  if(state.stamina<weapon.stamina){book.feedback('体力不足，歇一会再出手。');return false;}
  if(weapon.kind==='ranged'){
   if(!state.workTool(weapon.id))return false;
   if(weapon.ammo)state.transfer({[weapon.ammo]:1},-1);
  }
  state.stamina-=weapon.stamina;
  this.cooldown=weapon.cooldown;this.swingDuration=Math.min(.52,weapon.cooldown);
  this.swing=.001;this.swingWeapon=weapon;
  app.audio?.whoosh?.(.48);
  if(weapon.kind==='ranged')this.impact(weapon);
  return true;
 }
 swingAt(pressed,dt){
  if(this.swing){
   const weapon=this.swingWeapon;
   if(weapon.kind==='melee'&&this.swing<SWING_TIP&&this.swing+dt>=SWING_TIP)this.impact(weapon);
   this.swing+=dt;
   if(this.swing>=this.swingDuration)this.swing=0;
  }
  if(pressed)this.startAttack();
 }
 hitPlayer(dx,dz){
  const {app,state}=this.game,p=app.player,d=Math.hypot(dx,dz)||1;
  const front=(-Math.sin(p.yaw??0)*(-dx)-Math.cos(p.yaw??0)*(-dz))/d>.15;
  const block=this.guard>.6&&front&&state.stamina>=14;
  const damage=block?Math.ceil(this.spec.damage*.22):this.spec.damage;
  state.health=Math.max(8,state.health-damage);
  state.stamina=Math.max(0,state.stamina-(block?14:9));
  if(!block)this.hitsTaken++;
  this.hurtFlash=block?.14:.30;
  if(p.velocity){const push=block?.7:2.7;p.velocity.x+=dx/d*push;p.velocity.z+=dz/d*push;}
  app.audio?.meleeImpact?.(p.position,true);
 }
 releaseArrow(){
  const e=this.enemy,aim=this.charge;
  const x=e.x+Math.sin(e.yaw)*.40,y=e.y+1.32,z=e.z+Math.cos(e.yaw)*.40;
  const dx=aim.x-x,dy=aim.y-y,dz=aim.z-z,length=Math.hypot(dx,dy,dz)||1;
  this.enemyArrow={x,y,z,vx:dx*11/length,vy:dy*11/length,vz:dz*11/length,age:0};
  if(this.game.app.scene){
   if(!this.enemyArrowMesh){
    this.enemyArrowMesh=createProjectileModel('bow');this.game.app.scene.add(this.enemyArrowMesh);
   }
   const mesh=this.enemyArrowMesh;
   mesh.position.set(x,y,z);mesh.rotation.set(Math.asin(dy/length),Math.atan2(-dx,-dz),0,'YXZ');mesh.visible=true;
  }
  this.game.app.audio?.whoosh?.(.34);
 }
 clearEnemyArrow(){
  this.enemyArrow=null;
  if(this.enemyArrowMesh)this.enemyArrowMesh.visible=false;
 }
 advanceArrow(dt){
  const shot=this.enemyArrow;if(!shot)return;
  const {art,app}=this.game,p=app.player.position;
  const steps=Math.max(1,Math.ceil(dt*11/.18)),step=dt/steps;
  for(let i=0;i<steps;i++){
   shot.x+=shot.vx*step;shot.y+=shot.vy*step;shot.z+=shot.vz*step;shot.age+=step;
   const {x,y,z}=shot;
   if(shot.age>1.65||y<=art.ground(x,z)||app.colliders.resolveCapsule({x,y,z},.055,.1,0)){
    this.clearEnemyArrow();return;
   }
   if(Math.hypot(x-p.x,z-p.z)<.37&&y>p.y+.08&&y<p.y+1.75){
    this.hitPlayer(shot.vx,shot.vz);this.clearEnemyArrow();return;
   }
  }
  this.enemyArrowMesh?.position.set(shot.x,shot.y,shot.z);
 }
 aimArrow(p){
  this.charge={x:p.x,y:p.y+1.05,z:p.z};
  this.enemy.yaw=Math.atan2(p.x-this.enemy.x,p.z-this.enemy.z);
 }
 advanceBow(dt,p,d,yaw){
  const c=this.spec,e=this.enemy;
  if(this.phase==='chase'){
   e.yaw=yaw;
   if(d<4.4&&this.age<.65&&this.moveEnemy(yaw+Math.PI,c.speed*.84,dt,p.y))return;
   if(d<c.reach&&this.clearLine(e,p,1.32,1.05)){
    this.aimArrow(p);this.setPhase('windup');
   }else this.moveEnemy(yaw,c.speed,dt,p.y);
  }else if(this.phase==='windup'){
   if(this.recoil>.18){this.setPhase('recover');return;}
   // Early in the draw the archer tracks movement. Once the string is held, a side-step can win.
   if(this.age<c.windup*.48)this.aimArrow(p);
   if(this.age>=c.windup){this.releaseArrow();this.setPhase('recover');}
  }else if(this.age>=c.recovery&&!this.enemyArrow)this.setPhase('chase');
 }
 advanceEnemy(dt){
  const {app}=this.game,p=app.player.position,e=this.enemy,c=this.spec;
  const dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),targetY=p.y+(c.water?.8:0);
  const yaw=Math.atan2(dx,dz);
  if(this.enemyWeapon==='bow'){this.advanceArrow(dt);this.advanceBow(dt,p,d,yaw);return;}
  if(this.phase==='chase'){
   e.yaw+=Math.atan2(Math.sin(yaw-e.yaw),Math.cos(yaw-e.yaw))*Math.min(1,dt*10);
   if(d<c.reach&&Math.abs(e.y-p.y)<(c.water?3.5:1.6)&&this.clearLine(p,e,.72,c.water?.12:.64)){
    this.charge={yaw,targetY,followup:false};
    this.setPhase('windup');
   }else if(d>c.radius+.32)this.moveEnemy(yaw,Math.min(c.speed,(d-c.radius-.28)/Math.max(dt,.001)),dt,targetY);
  }else if(this.phase==='windup'){
   e.yaw=this.charge.yaw;
   if(this.age>=(this.charge.followup ? .34 : c.windup))this.setPhase('dash');
  }else if(this.phase==='dash'){
   const moved=this.touched||d<=c.contact*.72||this.moveEnemy(this.charge.yaw,c.dash,dt,this.charge.targetY);
   const ndx=p.x-e.x,ndz=p.z-e.z,dist=Math.hypot(ndx,ndz);
   const facing=Math.sin(e.yaw)*ndx+Math.cos(e.yaw)*ndz;
   const across=Math.abs(Math.cos(e.yaw)*ndx-Math.sin(e.yaw)*ndz);
   const inArc=this.enemyWeapon==='spear'?facing>.27&&across<.42:this.enemyWeapon?facing>dist*.10:facing>-.12;
   if(!this.touched&&dist<c.contact&&inArc&&Math.abs(p.y-e.y)<(c.water?1.65:1.25)&&this.clearLine(p,e,.68,c.water?.08:.6)){
    this.touched=true;
    this.hitPlayer(ndx,ndz);
   }
   if(!moved||this.age>=c.burst){
    if(!this.touched)this.evaded++;
    if(this.enemyWeapon==='stone_sword'&&!this.charge.followup&&dist<c.reach+.25){
     this.charge={yaw:Math.atan2(ndx,ndz),targetY,followup:true};this.setPhase('windup');
    }else this.setPhase('recover');
   }
  }else if(this.age>=c.recovery){
   if(this.kind==='squid'&&this.evaded)return this.finish('evaded');
   this.setPhase('chase');
  }
 }
 poseEnemy(dt){
  const spot=this.point,e=this.enemy,c=this.spec;
  const actor=spot.actor,vendor=spot.personActor||actor?.vendor;
  const windup=this.phase==='windup'?Math.sin(clamp(this.age/c.windup,0,1)*Math.PI*.5):0;
  const attack=this.phase==='dash'?Math.sin(clamp(this.age/c.burst,0,1)*Math.PI):
   this.enemyWeapon==='bow'&&this.phase==='recover'&&this.age<.22?1-this.age/.22:0;
  if(vendor){
   if(actor){actor.x=e.x;actor.y=e.y;actor.z=e.z;vendor.position.set(e.x,e.y,e.z);vendor.yaw=e.yaw;}
   vendor.group.position.set(e.x,e.y,e.z);vendor.group.rotation.y=e.yaw;
   vendor.combatPose={windup,attack,loaded:this.phase!=='recover',recoil:this.recoil/.24,walk:this.phase==='chase'?.8:this.phase==='dash'?1:0};
  }else if(actor){
   Object.assign(actor,{x:e.x,y:e.y,z:e.z,motion:null});
   actor.obj?.position.set(e.x,e.y,e.z);
   actor.obj?.rotation.set(windup*(c.water?-.18:.20)-attack*.17,e.yaw+(actor.modelYaw||0),this.recoil*.95);
   if(actor.obj?.animateFauna)actor.obj.animateFauna(this.phase==='dash'||this.phase==='chase'?'walk':'idle',dt,this.phase==='dash'?c.dash:c.speed);
  }
 }
 finish(result){
  const {state,book}=this.game,spot=this.point,kind=this.kind;
  if(!spot)return;
  const vendor=spot.personActor||spot.actor?.vendor;
  this.clearEnemyArrow();
  if(vendor){
   vendor.combatPose=null;
   if(spot.personActor){vendor.group.position.copy(vendor.position);vendor.group.rotation.y=vendor.yaw;}
  }
  this.point=null;this.guard=0;this.swing=0;
  if(spot.saltRescue){
   this.game.threats.endSalt(({won:'fought',lost:'evacuated',evaded:'lured'})[result]||'left');
   return;
  }
  if(spot.threat){
   this.game.threats.finish(spot.actor,result);
   return;
  }
  if(kind==='zhou'){
   if(result==='won')this.game.interact(spot,this.choice,true);
   else if(result==='lost'&&!state.detention)this.game.enterDetention();
   else this.game.save();
   return;
  }
  const actor=spot.actor,id='encounter-'+actor.serial;
  actor.restUntil=state.clock+(result==='won'?180:35);
  actor.mode='退回领地';actor.alert=0;
  if(result==='won'||result==='evaded'){
   const title=kind==='squid'?'沉船旁的大鱿鱼':'林子里的野猪';
   if(!state.has(id)){state.known[id]=title;state.journal.push({title,text:result==='won'?'你赶跑了野猪。':'你从旁边绕过去了。'});}
   if(result==='won'){state.cool[id]=state.clock+1440;state.transfer({meat:1});book.feedback('生肉 ×1');}
  }
  this.game.save();
 }
 update(dt){
  this.hitFlash=Math.max(0,this.hitFlash-dt);
  this.hurtFlash=Math.max(0,this.hurtFlash-dt);
  const {app,state}=this.game,p=app.player,input=app.input;
  const click=input?.hit?.('Mouse0')||input?.mouseDown&&!this.mouseWasDown;
  this.mouseWasDown=!!input?.mouseDown;
  this.cooldown=Math.max(0,this.cooldown-dt);
  if(!this.point){
   if(app.freeCam||input?.enabled===false||this.game.plan||app.game?.rod?.equipped||state.detention?.phase==='held'||this.game.ferryCrisis||!['walk','swim'].includes(p.mode)){
    this.swing=0;return false;
   }
   this.swingAt(click,dt);
   if(!this.point)return false;
   if(this.hp<=0)this.finish('won');
   return true;
  }
  if(app.freeCam||input?.enabled===false)return true;
  if(this.point.saltRescue&&p.mode==='walk'&&ledAway(this.point.saltRescue,this.enemy,p.position)){this.finish('evaded');return true;}
  const outOfReach=p.mode==='ferry'||p.mode==='boat'||p.mode==='deck'||(this.spec.water?p.mode==='walk':p.mode==='swim');
  if(planar(this.home,p.position)>this.leash||outOfReach){
   this.finish(this.kind==='squid'&&this.evaded?'evaded':'left');
   return true;
  }
  this.age+=dt;this.recoil=Math.max(0,this.recoil-dt);
  const guard=(input?.rightDown||input?.down?.('KeyG'))&&!this.swing&&!this.spec.water;
  this.guard=clamp(this.guard+(guard?1:-1)*dt*9,0,1);
  this.swingAt(click||input?.hit?.('KeyE'),dt);
  if(this.hp<=0){this.finish('won');return true;}
  this.advanceEnemy(dt);
  if(!this.point)return true;
  this.poseEnemy(dt);
  if(state.health<15||(this.kind==='zhou'&&this.hitsTaken>=3))this.finish('lost');
  return true;
 }
}
