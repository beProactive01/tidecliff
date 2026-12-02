import {settleSaltRescue} from './SaltRescue.js';
import {Color,Float32BufferAttribute,Mesh,Vector3} from '../engine/index.js';
import {createWeaponModel} from '../player/WeaponModels.js';
import {Vendor} from '../game/Vendor.js';
import {fishGeometry,PART} from '../world/fish/FishGeometry.js';
import {SPECIES} from '../world/fish/FishSpecies.js';
import {standard} from '../materials/Materials.js';
import {sculpt} from './AnimalSculpt.js';
import {fieldModel} from './FieldModels.js';
import {format} from './Voyage.js';

export const raiderCamp={id:'reef-fang-cache',name:'礁牙部落 · 物资箱',x:-734,z:-241,kind:'threat-cache'};
const campGuards=[
 {id:'fang-lookout',kind:'raider',weapon:'club',label:'营地哨兵',path:[[-724,-240],[-723,-231],[-730,-228]],loot:{boiled_water:1,old_cloth:1}},
 {id:'fang-guard',kind:'raider',weapon:'spear',label:'持矛守卫',path:[[-741,-234],[-749,-236],[-746,-246]],loot:{trip_food:1,rope:2,carpentry_flint:2}},
 {id:'fang-scout',kind:'raider',weapon:'spear',label:'营地巡守',path:[[-737,-251],[-729,-248],[-720,-247]],loot:{fixing_pin:1,carpentry_wood:3}},
];
const definitions=[
 ...campGuards,
 // Crews keep their equipment when the player returns. The first beach and story entrances stay clear.
 {id:'first-looter',kind:'raider',weapon:'club',label:'拿木棍的拾荒人',path:[[-83,470],[-79,472],[-82,474]],loot:{club:1,berries:3}},
 {id:'salt-spearman',kind:'raider',weapon:'spear',label:'盐岛持矛的守卫',path:[[601,38],[605,40],[602,42]],loot:{spear:1,trip_food:1}},
 {id:'cape-swordsman',kind:'raider',weapon:'stone_sword',label:'黑岬巡队长',path:[[-992,-582],[-988,-580],[-991,-578]],loot:{stone_sword:1,workshop_iron:2}},
 {id:'cape-bowman',kind:'raider',weapon:'bow',label:'黑岬弓手',path:[[-976,-646],[-972,-644],[-975,-642]],loot:{bow:1,arrow:6,trip_food:2}},
 {id:'mangrove-croc',kind:'crocodile',path:[[-742,-265],[-744,-259],[-739,-256]],loot:{meat:2,old_cloth:1}},
 {id:'pine-boar',kind:'boar',path:[[1379,-455],[1385,-448],[1372,-448]],loot:{meat:2}},
 {id:'first-shark',kind:'shark',label:'黑鳍礁鲨',depth:3.5,path:[[-55,582],[-40,589],[-45,575]]},
 {id:'salt-shark',kind:'shark',label:'黑鳍礁鲨',depth:2.9,path:[[482,95],[474,102],[485,106]]},
 {id:'reef-shark',kind:'shark',label:'灰鳍鲨',depth:3.2,path:[[120,1340],[112,1333],[125,1328]]},
];
const cacheLoot={boiled_water:3,trip_food:3,workshop_iron:3,fixing_pin:2};
const DAY=1440,resetDistance=64;
const distance=(x,z,p)=>Math.hypot(p.x-x,p.z-z);

function sharkModel(large){
 const geo=fishGeometry(SPECIES.blacktip,{lod:1,eyes:true});
 const position=geo.attributes.position,parts=geo.attributes.aData,colors=[],c=new Color();
 for(let i=0;i<position.count;i++){
  const y=position.getY(i),part=parts.getY(i);
  c.setHex(part===PART.EYE?0x161b18:y<-.021?0xdde0cf:part!==PART.BODY&&y>.052?0x313b3f:y>.035?0x52666a:0x859693);
  colors.push(c.r,c.g,c.b);
 }
 geo.setAttribute('color',new Float32BufferAttribute(colors,3));
 const mat=standard({name:'Patrolling reef shark',vertexColors:true,roughness:.48,side:'double',
  vertex:`let tail = clamp(-v.position.z * 2.4, 0., 1.); v.position.x += sin(frame.time * 8. + v.position.z * 13.) * tail * tail * .073;`});
 const mesh=new Mesh(geo,mat);mesh.scale.setScalar(large?3.1:2.45);mesh.receiveShadow=true;
 return mesh;
}

function crocodileModel(){
 const {joint,ring,taper,eye,finish}=sculpt('scales');
 const olive=0x555d32,bone=0xc3bf82,spine=0x303a25;
 ring([[0,.36,-.91],[0,.42,-.59],[0,.44,-.18],[0,.37,.29],[0,.32,.54]],
  u=>[.08+.28*Math.sin(Math.PI*u)**.74,.04+.21*Math.sin(Math.PI*u)**.8],
  (u,v)=>Math.sin(v)<-.55?bone:Math.sin(v)>.42?spine:olive,32,28);
 ring([[0,.34,.27],[0,.39,.56],[0,.335,.77],[0,.307,1.14],[0,.305,1.26]],
  u=>[.17+.067*Math.sin(u*Math.PI)-u*.055,.12-.067*u],olive,27,24);
 ring([[0,.24,.48],[0,.225,.78],[0,.223,1.12],[0,.228,1.24]],u=>[.148-.044*u,.06-.033*u],bone,22,22);
 for(const s of [-1,1]){
  eye(s*.146,.46,.66,.047,s);
  for(let j=0;j<7;j++){
   const z=.74+j*.064,x=s*(.144-.004*j);
   taper([[x,.283,z],[x*1.025,.235,z+.012]],.014,.001,0xf0dfb1);
  }
  for(const z of [-.59,.33]){
   const name=(s===1?'l':'r')+z;
   joint(name,[s*.22,.35,z]);
   taper([[s*.16,.36,z],[s*.43,.24,z+.10],[s*.46,.07,z-.08],[s*.56,.055,z+.06]],.108,.039,olive,18,12);
   for(let k=0;k<3;k++)taper([[s*.54,.055,z+.04],[s*(.57+.033*k),.043,z+.19-k*.02]],.033,.009,spine,8,8);
  }
 }
 joint('tail',[0,.37,-.72]);
 taper([[0,.37,-.65],[0,.285,-1.04],[.08,.195,-1.47],[.19,.132,-1.99],[.32,.12,-2.36]],.22,.008,olive,37,20);
 const root=finish();
 root.animateFauna=(clip,dt,speed)=>{
  root.phase=(root.phase||0)+dt*(3+speed*1.9);
  const tail=root.getObjectByName('tail');
  if(tail)tail.rotation.y=Math.sin(root.phase)*Math.min(.38,.12+speed*.04);
  for(const [i,name] of ['l-0.59','l0.33','r-0.59','r0.33'].entries()){
   const leg=root.getObjectByName(name);
   if(leg)leg.rotation.x=Math.sin(root.phase+((i===0||i===3)?0:Math.PI))*Math.min(.35,speed*.13);
  }
 };
 return root;
}

export class Threats{
 constructor(game){
  this.game=game;
  this.saltSite=game.art.points.find(site=>site.id==='tang');
  this.actors=definitions.map(def=>{
   const [x,z]=def.path[0],water=def.kind==='shark';
   return {...def,x,z,hx:x,hz:z,y:water?-def.depth:game.art.ground(x,z),waypoint:1,water,shown:false};
  });
 }
 get records(){return this.game.state.threats??={};}
 spawn(a){
  const {app,art}=this.game;
  if(a.kind==='raider'){
   a.vendor=new Vendor({name:a.label,position:new Vector3(a.x,a.y,a.z),look:{shirt:0x774e37,trousers:0x454934},
    character:{url:import.meta.env.BASE_URL+'models/characters/joe.glb',idle:'idle_neutral_01',greet:null,lookTint:0x996747}});
   a.vendor.equip(a.weapon,createWeaponModel(a.weapon));
   a.obj=a.vendor.group;app.scene.add(a.obj);
   return;
  }
  a.job=Promise.resolve().then(()=>a.kind==='shark'?sharkModel(a.id==='reef-shark'):a.kind==='crocodile'?crocodileModel():fieldModel(44))
   .then(obj=>{
    a.obj=obj;obj.visible=false;obj.position.set(a.x,a.y,a.z);
    if(a.kind==='boar')obj.scale.setScalar(1.75);
    app.scene.add(obj);return obj;
   }).catch(err=>art.errors.push('猛兽 '+a.id+' '+err.message));
 }
 // Load the boar as the player approaches. A slow model request must never
 // put the player in combat with an invisible opponent.
 prepareSalt(site){
  if(this.saltBoar)return this.saltBoar;
  const {art,app}=this.game;
  let best=null,bestScore=Infinity;
  for(let i=0;i<16;i++){
   const angle=Math.PI/2+i*Math.PI/8,x=site.x+Math.sin(angle)*4.8,z=site.z+Math.cos(angle)*4.8;
   const y=art.ground(x,z),candidate={x,y,z};
   if(app.colliders.resolveCapsule({...candidate},.54,1.3,0))continue;
   const score=Math.abs(y-site.y)+.25*(1-Math.sin(angle))+(this.game.encounter.clearLine(site,candidate,.9,.8)?0:5);
   if(score<bestScore){best=candidate;bestScore=score;}
  }
  if(!best)return;
  const actor=this.saltBoar={...best,id:'salt-field-boar',kind:'boar',hx:best.x,hz:best.z};
  const rescued=!!this.game.state.saltRescue;
  if(!rescued)this.spawn(actor);
  const fraction=rescued?-1.4/4.8:.54;
  const x=site.x+(best.x-site.x)*fraction,z=site.z+(best.z-site.z)*fraction;
  this.saltWorker=new Vendor({name:'小杨',position:new Vector3(x,art.ground(x,z),z),
   character:{url:import.meta.env.BASE_URL+'models/characters/joe.glb',idle:'idle_neutral_01',greet:null,lookTint:0xc5ab7c}});
  app.scene.add(this.saltWorker.group);
  return actor;
 }
 saltInteraction(site,choice){
  const {book,state,encounter}=this.game;
  if(choice===undefined){
   book.dialog('阿棠',{question:'「小杨的脚崴了，野猪还守着那袋粮。你沿盐池外面把它引远一点，我就能扶他走。来不及就丢粮。」',choices:['我来引开野猪','先扶人走，把粮留下']},i=>this.saltInteraction(site,i));
   return;
  }
  if(state.target?.id!=='tang'||state.saltRescue||encounter.point)return;
  if(choice===1){this.endSalt('evacuated');return;}
  const a=this.prepareSalt(site);
  const start=()=>{
   if(state.target?.id!=='tang'||state.saltRescue||encounter.point||book.tab!=='现场'||distance(site.x,site.z,this.game.app.player.position)>8)return;
   if(!a?.obj){book.dialog('阿棠',{question:'「趁现在，先把人扶出去。」',choices:['扶小杨离开']},()=>this.endSalt('evacuated'));return;}
   a.x=a.hx;a.z=a.hz;a.y=this.game.art.ground(a.x,a.z);
   a.obj.position.set(a.x,a.y,a.z);a.obj.visible=true;
   encounter.begin({saltRescue:site,fighter:'boar',actor:a,label:'盐场野猪'},0);
  };
  if(a&&!a.obj&&a.job)a.job.then(start);else start();
 }
 endSalt(result){
  const {state,book}=this.game;
  if(this.saltBoar?.obj)this.saltBoar.obj.visible=false;
  if(result==='left'){book.feedback('野猪又回到了粮袋旁。阿棠还在等你。');return;}
  const text=settleSaltRescue(state,result);
  if(text){this.game.save();book.dialog('盐场', {text:text+' 回去找阿棠拿信。'});}
 }
 update(dt){
  const {app,state,book,encounter,art}=this.game,player=app.player,p=player.position;
  if((state.target?.id==='tang'||state.saltRescue)&&!this.saltBoar&&distance(this.saltSite.x,this.saltSite.z,p)<55)this.prepareSalt(this.saltSite);
  if(state.target?.id==='tang'&&!state.saltRescue){
   const site=this.saltSite;
   if(this.saltBoar?.obj&&!encounter.point?.saltRescue){
    const a=this.saltBoar;
    a.obj.visible=distance(site.x,site.z,p)<48;
    if(a.obj.visible){a.obj.position.set(a.hx,art.ground(a.hx,a.hz),a.hz);a.obj.animateFauna?.('idle',dt,0);}
   }
  }
  if(this.saltWorker){
   const worker=this.saltWorker,site=this.saltSite;
   worker.group.visible=distance(site.x,site.z,p)<48;
   if(worker.group.visible){
    const a=this.saltBoar,dx=site.x-a.hx,dz=site.z-a.hz,n=Math.hypot(dx,dz)||1;
    const escaping=!!state.saltRescue||encounter.point?.saltRescue&&distance(site.x,site.z,encounter.enemy)>6;
    const tx=escaping?site.x+dx/n*1.4:site.x-dx*.54,tz=escaping?site.z+dz/n*1.4:site.z-dz*.54;
    const gap=distance(tx,tz,worker.position),walk=gap>.1,step=Math.min(1,dt*.85/Math.max(.01,gap));
    if(walk){
     const x=worker.position.x+(tx-worker.position.x)*step,z=worker.position.z+(tz-worker.position.z)*step;
     worker.yaw=Math.atan2(tx-x,tz-z);worker.position.set(x,art.ground(x,z),z);
     worker.group.position.copy(worker.position);worker.group.rotation.y=worker.yaw;
    }
    worker.combatPose={walk:walk?.45:0,recoil:escaping?0:.38};
    worker.update(dt,walk?null:p);
   }
  }
  for(const a of this.actors){
   const home=distance(a.hx,a.hz,p);
   const active=encounter.point?.actor===a;
   if(active){a.vendor?.update(dt,p);continue;}
   const record=state.threats?.[a.id];
   if(record?.until>=0){
    if(state.clock<record.until||home<resetDistance){if(a.obj)a.obj.visible=false;continue;}
    record.until=-1;
    [a.x,a.z]=a.path[0];a.y=a.water?-a.depth:art.ground(a.x,a.z);a.waypoint=1;
    this.game.save();
   }
   if(home>72){if(a.obj)a.obj.visible=false;continue;}
   if(!a.obj&&!a.job)this.spawn(a);
   if(!a.obj)continue;
   a.obj.visible=true;
   const [tx,tz]=a.path[a.waypoint],dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);
   const yaw=Math.atan2(dx,dz),walk=a.water?1.65:a.kind==='crocodile'?.62:1.26;
   if(d<.65)a.waypoint=(a.waypoint+1)%a.path.length;
   else{
    const step=Math.min(d,walk*dt),x=a.x+dx/d*step,z=a.z+dz/d*step,ground=art.ground(x,z);
    if(a.water){
     const surface=(player.waterMean??0)-.72;
     if(ground<surface-1){a.x=x;a.z=z;a.y=Math.max(ground+.62,Math.min(surface,-a.depth));}
     else a.waypoint=(a.waypoint+1)%a.path.length;
    }else{
     const trial={x,y:ground,z};
     const blocked=app.colliders.resolveCapsule(trial,.33,a.kind==='crocodile'?.55:1.65,.22);
     if(!blocked||planarMove(trial,a)>.012){Object.assign(a,trial);a.blocked=0;}
     else if((a.blocked=(a.blocked||0)+dt)>.75){a.blocked=0;a.waypoint=(a.waypoint+1)%a.path.length;}
    }
   }
   a.heading??=yaw;
   a.heading+=Math.atan2(Math.sin(yaw-a.heading),Math.cos(yaw-a.heading))*Math.min(1,dt*5);
   a.obj.position.set(a.x,a.y,a.z);a.obj.rotation.set(0,a.heading,0);
   if(a.vendor){a.vendor.position.set(a.x,a.y,a.z);a.vendor.yaw=a.heading;a.vendor.combatPose={walk:.53};a.vendor.update(dt,p);}
   else a.obj.animateFauna?.('walk',dt,walk);
   const inRange=distance(a.x,a.z,p)<(a.water?10:a.weapon==='bow'?13:a.kind==='raider'?8.2:6.5);
   const rightMode=a.water?player.mode==='swim':player.mode==='walk';
   if(rightMode&&inRange&&!encounter.point&&state.clock>=(a.cool||0)&&encounter.clearLine(p,a,.76,a.water?.16:.65)){
    encounter.begin({fighter:a.kind,actor:a,threat:true,label:a.label},0);
   }
  }
 }
 finish(a,result){
  const {state,book}=this.game;
  if(result!=='won'){
   a.cool=state.clock+18;
   this.game.save();return;
  }
  const prior=this.records[a.id],first=!prior?.wins;
  if(prior?.until>=0)return;
  this.records[a.id]={until:state.clock+(a.water?2*DAY:DAY),wins:(prior?.wins||0)+1};
  if(a.obj)a.obj.visible=false;
  const repeat=a.weapon==='bow'?{arrow:2}:a.weapon==='stone_sword'?{carpentry_flint:2,trip_food:1}:a.kind==='raider'?{trip_food:1}:a.loot?{meat:1}:null;
  const loot=first?a.loot:repeat;
  if(loot)state.transfer(loot);
  if(first)state.journal.push({title:a.label||({raider:'礁牙部落',boar:'松脊岛野猪',crocodile:'红树林鳄'})[a.kind],text:loot?'赶跑对手后，你拿到了 '+format(loot)+'。':'你把鲨鱼赶跑了。'});
  if(loot)book.feedback(format(loot));
  this.game.save();
 }
 claim(){
  const s=this.game.state;
  if(s.has(raiderCamp.id))return '物资箱已经取过了。';
  if(campGuards.some(a=>(s.threats?.[a.id]?.until??-1)<0))return '营地还有巡守，暂时打不开物资箱。';
  s.transfer(cacheLoot);
  s.known[raiderCamp.id]='取走了营地物资';
  s.journal.push({title:'礁牙部落',text:'三个巡守都已退开，你打开了物资箱。'});
  this.game.save();
  return '打开营地物资箱，取得 '+format(cacheLoot)+'。';
 }
}
const planarMove=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
