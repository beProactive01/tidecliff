import {updateReefTurtle} from './RiggedFauna.js';
import {refuge,finishChase,advanceDistant,shoreActivity} from './Ecology.js';
import {fieldList} from './FieldList.js';
import {fieldModel} from './FieldModels.js';
import {equippedWeapon} from './Weapons.js';
import {fishTypes} from './ReefLife.js';
const area={
 shallows:[14,554],lagoon:[-20,552],wreck:[-29,2027],village:[42,-157],forest:[-83,-165],
 marsh:[-546,-170],springs:[1264,-621],ridge:[-107,-212],pine:[1239,-641],
 first:[13,492],west:[-687,854],cape:[-1151,-803],salt:[607,5]
};
// Home patches and diel schedules are game design parameters. Distant populations are
// dormant and recovery is recorded by site, independently of their animated near-field actors.
const habitat={
 23:'lagoon',25:'shallows',26:'lagoon',27:'shallows',29:'shallows',30:'lagoon',31:'lagoon',
 32:'first',33:'marsh',34:'first',35:'village',36:'springs',37:'forest',38:'village',39:'pine',
 40:'forest',41:'ridge',42:'marsh',43:'first',44:'forest',45:'west',46:'marsh',47:'pine',48:'first',49:'first',50:'forest',51:'springs',52:'salt',
 53:'shallows',54:'marsh',55:'salt',56:'first',57:'ridge',58:'pine',59:'marsh',60:'first',61:'forest',62:'pine',63:'village',64:'village',
 65:'first',66:'first',67:'marsh',68:'salt',69:'springs',70:'springs',71:'cape',72:'ridge',73:'springs',74:'first',75:'shallows',
 76:'shallows',77:'lagoon',78:'shallows',79:'lagoon',80:'lagoon',81:'wreck'
};
const flying=new Set([40,41,42,47,48,49,53,54,55,56,57,58]),staticIds=new Set([25,27,...Array.from({length:23},(_,i)=>59+i)]);
const night=new Set([29,31,35,36,37,38,39,40,41,42,50,51,52,58]);
const prey=new Map([[34,52],[35,48],[36,52],[39,43],[41,47],[50,52],[56,48],[57,43],[58,52],[29,26],[31,26]]);
const forage=new Map([[32,60],[43,66],[44,69],[45,67],[47,74],[48,74],[49,74],[54,26],[55,28]]);
const patches=[[32,60,'first'],[36,52,'springs'],[41,47,'ridge'],[29,26,'lagoon'],[44,43,'forest'],[57,43,'ridge']];
const aquatic=i=>i<=31||i>=75;
const near=(x,z,p)=>Math.hypot(x-p.x,z-p.z);
const gamePrey={
 43:{height:.25,radius:.30,hp:22},44:{height:.62,radius:.53,hp:49},45:{height:.80,radius:.52,hp:46}
};
const groundHoppers=new Set([36,37,38,52]);
const waders=new Set([54,55]);
const flightHeight={53:15,54:6,55:4,56:1.8,57:22,58:6};
const landCrab=46;
const strideFor=id=>id===landCrab?.18:id<=35?.14:waders.has(id)?.34:.24;
const clamp01=v=>Math.max(0,Math.min(1,v));
export class Fieldwork{
 constructor(game){
  this.game=game;this.app=game.app;this.actor=[];this.elapsed=0;this.scan=0;
  for(const [key,region] of Object.entries(habitat)){
   const id=Number(key),[ax,az]=area[region],n=[43,48,49,66,69,73,74,75,76].includes(id)?3:1;
   for(let j=0;j<n;j++)this.add(id,ax+Math.cos(id*2.4+j)*((id%5)+j*2),az+Math.sin(id*2.4+j)*((id%6)+j*2),region,j,false);
  }
  for(const [hunter,food,region] of patches){
   const [x,z]=area[region];if(!this.actor.some(a=>a.id===food&&a.region===region))this.add(food,x+3,z+1,region,1,false);
   if(!this.actor.some(a=>a.id===hunter&&a.region===region))this.add(hunter,x+8,z+2,region,1,false);
  }
  this.add(26,-4.5,549,'南滩浅礁',0,false);
  this.add(49,16.8,514,'南滩花径',0,false);
  this.add(74,17.5,515,'南滩花径',0,false);
  this.add(40,14.5,512,'南滩花径',0,false);
  this.add(46,-3.0,533,'南滩潮线',0,false);
  this.add(44,-125,-228,'废梯田',0,true);this.add(29,-29,2027,'沉桅深窟',0,true);
  this.add(44,-78,-150,'白墙港林道',0,true);
  this.actor.at(-1).story='cave';
  game.state.populations??={};
  const fish=this.app.reef.fish;fish.unavailable=index=>(game.state.populations[fish.populationKey(index)]||0)>game.state.clock;
 }
 add(id,x,z,region,j,boss){
  if(id===45){
   // Place grazers on a reachable shelf, clear of the sheer rock face.
   let best=Infinity,bx=x,bz=z;
   for(let dx=-22;dx<=22;dx+=2)for(let dz=-22;dz<=22;dz+=2){
    const X=x+dx,Z=z+dz,y=this.game.art.ground(X,Z);
    if(y<3)continue;
    const relief=Math.max(...[[3,0],[-3,0],[0,3],[0,-3]].map(([u,v])=>Math.abs(this.game.art.ground(X+u,Z+v)-y)));
    const score=relief+.014*Math.hypot(dx,dz);if(score<best){best=score;bx=X;bz=Z;}
   }
   x=bx;z=bz;
  }
  if(id===55){x=530+j*1.8;z=70+j*1.1;}
  const a={id,serial:'field-'+id+'-'+region+'-'+j,x,z,hx:x,hz:z,y:this.game.art.ground(x,z),phase:id*.69+j,region,boss,mode:'栖息',cool:0};
  if(aquatic(id)&&a.y>-.8){for(let i=0;i<60&&a.y>-.8;i++){a.z+=1;a.y=this.game.art.ground(x,a.z);}a.hz=a.z;}
  if([46,54,55].includes(id)){
   let best=Infinity;
   for(let dz=-10;dz<=10;dz++)for(let dx=-10;dx<=10;dx++){
    const y=this.game.art.ground(x+dx,z+dz),score=Math.abs(y-.1)+.018*Math.hypot(dx,dz);
    if(score<best){best=score;a.feeding={x:x+dx,z:z+dz};}
   }
  }
  this.actor.push(a);
 }
 spawn(a){
  a.job=fieldModel(a.id).then(obj=>{
   const size=a.boss?(a.id===44?2.2:3.0):({43:1.12,32:1.25,33:.64,34:.46,35:.52,36:.48,37:.43,38:.64,46:.55,47:.22,48:.14,49:.29,50:.37,51:.26,52:.24,53:1.5,54:1.2,55:.65,56:.5,57:1.4,58:.85})[a.id]||1;
   obj.visible=false;a.clip=a.id===40?'flight':'idle';obj.scale.setScalar(size);obj.position.set(a.x,a.y,a.z);this.app.scene.add(obj);a.obj=obj;if(a.id===29)a.arms=Array.from({length:8},(_,i)=>obj.getObjectByName('arm'+i));a.legs=['FrontRight','RearLeft','FrontLeft','RearRight'].map(name=>{
    const limb=obj.getObjectByName('leg'+name);
    return limb&&{limb,y:limb.position.y};
   });if(a.id===26||a.id===46)a.walking=obj.children.filter(c=>c.name.startsWith('walking'));a.wings=[obj.getObjectByName('wingLeft'),obj.getObjectByName('wingRight')];
  }).catch(e=>{this.game.art.errors.push('物种 '+a.id+' '+e.message);console.error(e);});
 }
 update(dt){
  this.elapsed+=dt;updateReefTurtle(this,dt,this.app.player.position);
  for(const a of this.actor){
   if(this.game.encounter.point?.actor===a)continue;
   if(!a.obj?.visible||!a.motion)continue;
   const {sleeping,len,airborne,grounded,fromX,fromZ,started,duration}=a.motion,id=a.id,t=this.elapsed;
   const obj=a.obj,blend=1-Math.exp(-dt*18);
   const px=a.drawX,pz=a.drawZ;
   // Each AI update adds one segment. Traverse it evenly so footfalls do not surge on the AI tick.
   const progress=clamp01((t-started)/duration);
   a.drawX=fromX+(a.x-fromX)*progress;a.drawZ=fromZ+(a.z-fromZ)*progress;
   obj.position.x=a.drawX;obj.position.z=a.drawZ;
   const stride=strideFor(id)*obj.scale.x;
   const travel=Math.hypot(a.drawX-px,a.drawZ-pz),speed=dt>0?travel/dt:0;
   const effort=clamp01(speed/(obj.scale.x*.42));
   if(grounded)a.stepPhase=((a.stepPhase??0)+travel/stride)%1;
   const stepPhase=a.stepPhase??0;
   let lift=0;
   if(grounded&&groundHoppers.has(id)){
    const flight=clamp01(stepPhase/.62);
    const hop=flight*flight*(3-2*flight);
    const offset=(hop-stepPhase)*stride*effort,yaw=a.heading??0;
    obj.position.x+=Math.sin(yaw)*offset;obj.position.z+=Math.cos(yaw)*offset;
    lift=4*flight*(1-flight)*obj.scale.x*.13*effort;
   }
   const height=grounded?this.game.art.ground(obj.position.x,obj.position.z)+lift:a.y;
   obj.position.y+=(height-obj.position.y)*(grounded&&!waders.has(id)?1:blend);
   const turn=(a.heading??obj.rotation.y)-obj.rotation.y;
   obj.rotation.set(obj.rotation.x+((a.pitch||0)-obj.rotation.x)*blend,
    obj.rotation.y+Math.atan2(Math.sin(turn),Math.cos(turn))*blend,
    obj.rotation.z+((a.bank||0)-obj.rotation.z)*blend,'YXZ');
   if(obj.animateFauna){
    const wasMoving=a.clip==='walk'||a.clip==='hop';
    const moving=speed>obj.scale.x*(wasMoving ? .065 : .12);
    a.clip=id===40?'flight':moving?(id===43?'hop':'walk'):(id===44&&!sleeping?'root':'idle');
    obj.animateFauna(a.clip,dt,speed);
   }
   if(a.walking)for(const limb of a.walking){
    const side=limb.name[7]==='R'?1:-1,index=Number(limb.name.at(-1));
    const crab=id===landCrab;
    const phase=crab?stepPhase*2*Math.PI+(index+(side>0?1:0))*Math.PI:t*8+index*2.1+side*1.5;
    const motion=sleeping?0:crab?.30*effort:Math.min(.38,len*.65);
    limb.rotation.y=side*motion*Math.sin(phase);
    limb.rotation.z=side*motion*.62*Math.max(0,Math.cos(phase));
   }
   for(let j=0;j<a.legs.length;j++)if(a.legs[j]){
    const {limb,y}=a.legs[j],phase=(stepPhase+(j<2?0:.5))%1;
    const swing=clamp01((phase-.62)/.38),back=clamp01(phase/.62);
    const bend=back*(1-swing*swing*(3-2*swing));
    const strength=grounded?effort:0;
    limb.rotation.x=(bend*2-1)*(.44*strength);
    limb.position.y=y+Math.sin(Math.PI*swing)*.027*strength;
   }
   if(a.arms)for(let j=0;j<8;j++){
    const pull=Math.sin(t*(len>.5?2.1:.8)+j*.82+a.phase);a.arms[j].rotation.y=.095*pull;
    a.arms[j].rotation.z=.053*pull*Math.cos(j*Math.PI/4);
   }
   if(id===23||id===29||id===31){const size=a.boss?3:1;a.obj.scale.y=size*(.97+.07*Math.sin(t*2+a.phase));}
   if(a.wings[0]||a.wings[1]){
    const frequency=id===53?1.65:waders.has(id)?2.7:0;
    const beat=airborne?Math.sin(t*(frequency?2*Math.PI*frequency:id===49?13:id===48?21:id<=42?8:id===57?2.4:4)+a.phase):0;
    a.obj.rotation.z=.08*beat;
    if(a.wings[0])a.wings[0].rotation.z=-beat*.47;
    if(a.wings[1])a.wings[1].rotation.z=beat*.47;
   }
  }
  this.scan+=dt;if(this.scan<.10)return;
  const step=Math.min(.3,this.scan);this.scan=0;
  const game=this.game,s=game.state,p=this.app.player.position,t=this.elapsed,hr=this.app.settings.timeOfDay,dark=hr<6||hr>18.5,list=[];
  const record=(id,x,y,z,action,reach,extra)=>{
   if(near(x,z,p)<=reach)list.push({id:'wild-'+id,name:action+fieldList[id][1],creature:true,species:id,x,y,z,reach,...extra});
  };
  const actors=this.actor,weapon=equippedWeapon(s);
  if(this.nextRegion===undefined||s.clock>=this.nextRegion){advanceDistant(s,actors,prey,night,hr,p);this.nextRegion=s.clock+5;}
  for(const a of actors){
   if(game.encounter.point?.actor===a)continue;
   const d=near(a.hx,a.hz,p),id=a.id;
   if(d>65){a.wasVisible=false;a.present=false;if(a.obj)a.obj.visible=false;continue;}
   if((s.populations[a.serial]||0)>s.clock){a.wasVisible=false;a.present=false;if(a.obj)a.obj.visible=false;continue;}
   if(!a.job)this.spawn(a);if(!a.obj)continue;
   const stationary=staticIds.has(id),fly=flying.has(id),wet=aquatic(id),swim=wet&&[23,31].includes(id);
   const fruitBatOut=id===40&&(hr<6.35||hr>=17.65);
   const sleeping=!stationary&&(id===40?!fruitBatOut:night.has(id)?!dark:dark)&&!a.boss;
   const bat=id>=40&&id<=42;
   if(bat&&sleeping){a.wasVisible=false;a.present=false;a.obj.visible=false;continue;} // Out of sight in a canopy or a cave roost.
   const tideAction=shoreActivity(id,.46*Math.sin(s.clock/84));
   const danger=near(a.x,a.z,p);let tx=a.hx,tz=a.hz;
   const restUntil=a.boss?Math.max(a.restUntil||0,s.cool['encounter-'+a.serial]||0):0;
   if(a.story&&s.target?.id===a.story&&danger<5.4&&Math.abs(p.y-a.y)<1.8&&!game.encounter.point
    &&!s.has('encounter-'+a.serial)&&s.clock>=restUntil){
    a.obj.position.set(a.x,a.y,a.z);a.obj.visible=true;a.motion=null;
    game.encounter.begin({boss:true,species:id,actor:a},0);return;
   }
   if(id===landCrab){
    // Hold the retreat point until the player leaves the home patch.
    if(d>4&&danger>3.6)a.crabRetreat=null;
    if(!sleeping&&danger<2.4&&(!a.crabRetreat||near(a.crabRetreat.x,a.crabRetreat.z,p)<1.45)){
     const dx=danger>.01?(a.x-p.x)/danger:1,dz=danger>.01?(a.z-p.z)/danger:0;
     a.crabRetreat={x:a.x+dx*2.6,z:a.z+dz*2.6};
    }
   }
   if(stationary){a.mode=id>=76?'礁面附着':id>=59?'沿光生长':'潮池觅食';}
   else if(sleeping){const cover=refuge(a);tx=cover.x;tz=cover.z;a.mode='在掩体里休息';}
   else if(a.boss&&s.clock<restUntil){a.mode='返回领地深处';}
   else if(a.hurtUntil>s.clock){
    const away=Math.max(.01,danger);
    tx=a.x+(a.x-p.x)*4/away;tz=a.z+(a.z-p.z)*4/away;a.mode='受惊逃开';
   }
   else if(a.boss&&danger<7){
    a.alert=(a.alert||0)+step;a.mode=a.alert<1.65?'抬头示警':'短距离驱离';
    if(a.alert>1.65&&d<8&&Math.abs(p.y-a.y)<1.8){tx=p.x;tz=p.z;if(danger<2&&s.clock>a.cool){s.health=Math.max(2,s.health-9);a.cool=s.clock+5;game.encounter.hurtFlash=.2;}}
   }else if(id===landCrab&&a.crabRetreat){
    ({x:tx,z:tz}=a.crabRetreat);a.mode='退向掩体';
   }else if(danger<(id===43?7:id===44?5:2.4)){
    a.mode=fly?'惊飞':id===43?'折返灌丛':id===29?'缩回石缝':'退向掩体';
    const dx=(a.x-p.x)/(danger||1),dz=(a.z-p.z)/(danger||1);tx+=dx*4+Math.sin(t*5)*.7;tz+=dz*4;
   }else if(tideAction&&a.feeding){
    const destination=Math.sin(s.clock/84)<0?a.feeding:refuge(a);
    tx=destination.x;tz=destination.z;a.mode=tideAction;
   }else{
    a.alert=0;
    const rest=s.territories?.[a.serial];
    const food=actors.find(v=>v.id===prey.get(id)&&v.present&&(s.populations[v.serial]||0)<=s.clock&&near(v.x,v.z,a)<10);
    const pred=actors.find(v=>prey.get(v.id)===id&&v.mode==='追踪食物'&&near(v.x,v.z,a)<5);
    const plant=actors.find(v=>v.id===forage.get(id)&&v.present&&near(v.x,v.z,a)<11);
    if(pred){const hide=refuge(a);tx=hide.x;tz=hide.z;a.mode='逃往岩缝和根丛';}
    else if(food&&s.clock>=(rest?.until||0)&&Math.sin(t*.24+a.phase)>.15){
     a.pursuit=(a.pursuit||0)+step;a.mode='追踪食物';tx=food.x;tz=food.z;
     const hidden=near(food.x,food.z,refuge(food))<.85;
     const caught=!hidden&&near(food.x,food.z,a)<.7;
     if(a.pursuit>4.2||hidden||caught){const result=finishChase(s,a,food,caught);a.mode=result.result;if(caught){food.present=false;food.obj.visible=false;}}
    }else if(plant&&Math.sin(t*.19+a.phase)>.28){
     tx=plant.x;tz=plant.z;a.mode=[47,48,49].includes(id)?'在花序间访花':'在草丛边取食';
    }else if(s.clock<(rest?.until||0)){a.mode=rest.result;const cover=refuge(a);tx=cover.x;tz=cover.z;}
    else{a.mode=waders.has(id)?'沿浅滩觅食':fly?(id===48||id===49?'访花':'沿林缘盘旋'):wet?'礁边巡游':id===44?'拱土找根':'边走边觅食';
     const r=id===53?19:id===57?14:fly&&!waders.has(id)?4:swim?2.5:id===44?2.8:1.3;
     tx+=r*Math.cos(t*.23+a.phase);tz+=r*Math.sin(t*.34+a.phase);}
   }
   if(waders.has(id)&&!sleeping&&danger<2.4)a.flightUntil=t+3.4;
   const airborne=fly&&!sleeping&&(!waders.has(id)||t<(a.flightUntil??0));
   const grounded=!wet&&!airborne&&!stationary;
   const retreat=danger<(id===43?7:id===44?5:2.4)&&!sleeping;
   const groundSpeed=id===landCrab?(a.crabRetreat?.48:.20):id===43?(retreat?2.2:.90):id>=32&&id<=39?.37:waders.has(id)?.56:groundHoppers.has(id)?.40:.75;
   const speed=stationary?0:a.boss?1.4:airborne?(id===53?5.3:id===57?4.7:waders.has(id)?3.6:1.9):groundSpeed;
   const dx=tx-a.x,dz=tz-a.z;
   const len=Math.hypot(dx,dz),f=Math.min(1,step*speed/(len||1));
   a.x+=dx*f;a.z+=dz*f;
   if([43,44,45].includes(id)){
    const foot={x:a.x,y:game.art.ground(a.x,a.z)+.04,z:a.z};
    if(this.app.colliders.resolveCapsule(foot,id===43?.14:.34,id===43?.32:.8,.14)){a.x=foot.x;a.z=foot.z;}
   }
   const gr=wet?this.app.reef.floorHeightAt(a.x,a.z):game.art.ground(a.x,a.z);
   const surface=fly?Math.max(gr,.46*Math.sin(s.clock/84)):gr;
   const cruise=flightHeight[id]??1.1;
   const coastLift=waders.has(id)?clamp01(((a.flightUntil??0)-t)/1.2):1;
   a.y=(airborne?surface:gr)+(airborne?(cruise+Math.sin(t*(id>=53?.55:1.8)+a.phase)*cruise*.22)*coastLift:swim?Math.min(Math.max(.12,-gr-.55),.75+.2*Math.sin(t*.9)):0);
   if(bat)a.y+=1.35+.38*Math.sin(t*.8+a.phase);
   a.present=true;
   // Tiny animals keep moving even when their mesh is hidden.
   const tiny=id>=36&&id<=38||id>=47&&id<=52;
   a.obj.visible=!tiny||danger<23;
   a.obj.updateDetail?.(danger);
   if(!a.wasVisible){a.obj.position.set(a.x,a.y,a.z);a.drawX=a.x;a.drawZ=a.z;a.obj.rotation.y=Math.atan2(dx,dz);}
   a.wasVisible=a.obj.visible;
   a.motion={sleeping,len,airborne,grounded,fromX:a.drawX,fromZ:a.drawZ,started:t,duration:step};
   if(!stationary&&len>.12){
    let heading=Math.atan2(dx,dz);
    if(id===landCrab){
     const old=a.heading??heading;
     heading+=Math.sin(old-heading)>=0?Math.PI/2:-Math.PI/2;
    }
    a.heading=heading;
   }
   if([36,37,38,43,44,45].includes(id)){
    const yaw=a.heading??0, sn=Math.sin(yaw),cs=Math.cos(yaw), span=id<39?.09:.30;
    const slope=(dx,dz)=>(game.art.ground(a.x+dx,a.z+dz)-game.art.ground(a.x-dx,a.z-dz))/(2*span);
    const angle=v=>Math.max(-.53,Math.min(.53,Math.atan(v)));
    a.pitch=-angle(slope(sn*span,cs*span));a.bank=angle(slope(cs*span,-sn*span));
   }
   if(a.boss&&s.clock>=restUntil)record(id,a.x,a.y,a.z,'靠近',5,{actor:a,boss:true});
   else if(!a.boss&&gamePrey[id]&&weapon&&weapon.medium!=='water')record(id,a.x,a.y,a.z,'狩猎',3.2,{actor:a});
  }
  const fish=this.app.reef.fish;
  for(const g of fish.activeGroups){
   const id=g.surveyId??fishTypes.indexOf(g.sp.model);
   if(id===82){
    const k=g.offset*3;
    if(!s.evidence?.['field-manta'])record(id,fish.pos[k],fish.pos[k+1],fish.pos[k+2],'观察',8,{observation:true});
    continue;
   }
   if(!s.bag.island_capture_tool||id<0||id>15||near(g.center.x,g.center.z,p)>40)continue;
   for(let j=g.offset;j<g.offset+g.count;j++){
    const k=j*3;
    if(!fish.unavailable(j))record(id,fish.pos[k],fish.pos[k+1],fish.pos[k+2],'网捕',3.2,{fishIndex:j,populationKey:fish.populationKey(j)});
   }
  }
  game.wild=list;
 }
 *huntTargets(water,range){
  const s=this.game.state,p=this.app.player.position;
  if(!water){
   for(const actor of this.actor){
    const species=gamePrey[actor.id];
    if(!species||actor.boss||!actor.present||!actor.obj?.visible||(s.populations[actor.serial]||0)>s.clock)continue;
    const pos=actor.obj.position||actor;
    if(near(pos.x,pos.z,p)>range+species.radius)continue;
    yield {x:pos.x,y:pos.y+species.height,z:pos.z,radius:species.radius,actor,key:actor.serial};
   }
   return;
  }
  const fish=this.app.reef.fish;
  for(const group of fish.activeGroups){
   const species=group.surveyId??fishTypes.indexOf(group.sp.model);
   if(species<0||species>20)continue;
   for(let index=group.offset;index<group.offset+group.count;index++){
    const k=index*3,x=fish.pos[k],y=fish.pos[k+1],z=fish.pos[k+2];
    const radius=Math.max(.12,Math.min(.55,(fish.size?.[index]||.42)*.32));
    if(near(x,z,p)<=range+radius&&!fish.unavailable(index))yield {x,y,z,radius,index,key:fish.populationKey(index),species};
   }
  }
 }
 hitPrey(target,damage){
  const g=this.game,s=g.state,a=target.actor;
  if((s.populations[target.key]||0)>s.clock)return;
  if(a){
   if(!a.present||!a.obj?.visible)return;
   const hp=a.hurtUntil>s.clock?a.huntHp:gamePrey[a.id].hp;
   a.huntHp=Math.max(0,hp-damage);a.hurtUntil=s.clock+20;
   if(a.huntHp){g.book.feedback(fieldList[a.id][1]+'受伤逃开了。');return;}
   a.present=false;a.obj.visible=false;
  }else{
   const fish=this.app.reef.fish;
   if(fish.populationKey(target.index)!==target.key||fish.unavailable(target.index))return;
   fish.panic[target.index]=1;
  }
  s.populations[target.key]=s.clock+2880;
  s.transfer(a?{meat:2,old_cloth:1}:{fish_raw:1});
  g.wild=g.wild.filter(item=>a?item.actor!==a:item.populationKey!==target.key);
  g.book.feedback(a?'获得生肉 ×2、旧布 ×1。':'捕到'+fieldList[target.species][1]+'，获得生鱼 ×1。');
  g.save();
 }
 interact(p){
  const g=this.game,s=g.state,b=g.book;
  if(p.observation){
   const detail=fieldList[p.species][3];s.evidence??={};
   if(!s.evidence['field-manta']){
    s.evidence['field-manta']=detail;s.journal.push({title:'看到了蝠鲼',text:detail});
    g.save();b.dialog('蝠鲼',{text:detail});
   }
   return;
  }
  if(p.boss){
   if(s.clock>=Math.max(p.actor.restUntil||0,s.cool['encounter-'+p.actor.serial]||0))g.encounter.begin(p,0);
   return;
  }
  if(p.actor){
   if(s.populations[p.actor.serial]>s.clock)return;
   g.encounter.startAttack();
   return;
  }else{
   const fish=g.app.reef.fish;
   const available=()=>s.bag.island_capture_tool&&fish.populationKey(p.fishIndex)===p.populationKey&&!fish.unavailable(p.fishIndex);
   if(!available())return;
   b.dialog(fieldList[p.species][1],{question:'网到一条鱼。',choices:['收下','放生']},i=>{
    b.close();
    if(!available())return;
    if(i===1)fish.panic[p.fishIndex]=1;
    else{s.populations[p.populationKey]=s.clock+2880;s.transfer({fish_raw:1});b.feedback('获得生鱼 ×1。');}
    g.wild=g.wild.filter(a=>a!==p);g.save();
   });
   return;
  }
 }
}
