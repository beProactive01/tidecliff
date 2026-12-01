import {addShoreFind,seatShoreFind,addRushBed} from './ShoreFinds.js';
import {hoofTrail} from './HoofTrail.js';
import {detailLandscape} from './Landscape.js';
import {makeCoastalWorks} from './CoastalWorks.js';
import {dressWorksites,dressCaves} from './Worksites.js';
import {addVaults} from './Vaults.js';
import {Box3,Mesh,Group,Vector3,Color} from '../engine/index.js';
import {KitBuilder,LAYER,Shapes,place,loadStallAssets} from '../game/StallKit.js';
import {Vendor} from '../game/Vendor.js';
import {model} from './Models.js';
import {sites,resources,firstPier} from './Route.js';
import {islands,coast} from './Archipelago.js';
import {pieces} from './Voyage.js';
// Two walk-through openings on each system. The native ground runs through the interior.
export const caves=[
 ['老柏根干洞',-96,-177,16,0.3],['碎石竖井',-1032,821,19,1.3],['低潮海拱',40,444,14,-.9],
 ['白礁潜廊',32,49,14,1.2],['双瀑水房',1304,-522,17,-.6],['废窑夹层',-113,-240,16,1.1],
 ['风眼裂洞',1247,778,20,-.3],['沉桅深窟',-29,2025,18,.65]
];
export class Scenery{
 constructor(app){
  this.app=app;this.actors=[];this.lamps=[];this.fruitSites=[];this.drawn=new Map();this.prefabs=new Map();this.stream=[];this.errors=[];this.detailed=[];
  this.rockBounds=new Map();
 }
 ground(x,z){return this.app.terrainData.heightAt(x,z);}
 box(x,y,z,w,h,d,yaw=0,walkable=false,solid=true){
  return this.app.colliders.addBox(new Vector3(x,y,z),new Vector3(w/2,h/2,d/2),yaw,{walkable,solid,tag:'expedition'});
 }
 addRockCollider(id,model,x,y,z,yaw,scale){
  let bounds=this.rockBounds.get(id);
  if(!bounds){bounds=new Box3().setFromObject(model);this.rockBounds.set(id,bounds);}
  if(bounds.isEmpty())return;
  const [sx,sy,sz]=Array.isArray(scale)?scale:[scale,scale,scale];
  const {min,max}=bounds,half=new Vector3((max.x-min.x)*sx*.5,(max.y-min.y)*sy*.5,(max.z-min.z)*sz*.5);
  const lx=(min.x+max.x)*sx*.5,lz=(min.z+max.z)*sz*.5;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const wx=x+lx*c+lz*s,wz=z-lx*s+lz*c;
  const bottom=y+min.y*sy;
  // Broad lower body and a narrower, walkable shoulder fit the rounded shape.
  // Insets keep the empty corners of the mesh bounds out of the collision.
  for(const [footprint,top] of [[.76,.72],[.47,.90]]){
   const h=half.y*top;
   this.app.colliders.addBox(new Vector3(wx,bottom+h,wz),new Vector3(half.x*footprint,h,half.z*footprint),yaw,
    {walkable:true,tag:id});
  }
 }
 async add(id,x,z,yaw=0,s=1,y=this.ground(x,z),parent=this.app.scene){
  const obj=await model(id);
  if(id==='boulder'&&parent===this.app.scene)this.addRockCollider(id,obj,x,y,z,yaw,s);
  obj.position.set(x,y,z);obj.rotation.y=yaw;
  if(Array.isArray(s))obj.scale.set(...s);else obj.scale.setScalar(s);parent.add(obj);
  if(obj.updateDetail&&parent===this.app.scene){
   this.detailed.push(obj);const p=this.app.player.position;obj.updateDetail(Math.hypot(x-p.x,z-p.z));}
  return obj;
 }
 asset(...args){this.stream.push({args});}
 streamNear(x,z){
  for(const obj of this.detailed)if(obj.visible)obj.updateDetail(Math.hypot(obj.position.x-x,obj.position.z-z));
  for(const slot of this.stream){
   const [id,px,pz]=slot.args;
   const near=Math.hypot(px-x,pz-z)<(slot.range||(id==='watchtower-scrap'?400:160));
   if(!slot.job&&near)slot.job=(slot.load?slot.load():this.add(...slot.args)).then(obj=>{slot.obj=obj;}).catch(e=>{this.errors.push(id+': '+e.message);console.error(id,e);});
   if(slot.obj)slot.obj.visible=near&&(!slot.when||slot.when());
  }
 }
 prop(kind,prop){
  const key=kind+':'+(prop||'');if(this.prefabs.has(key))return this.prefabs.get(key);
  const K=new KitBuilder(this.kit,109);
  const box=(w,h,d,x,y,z,layer=LAYER.WALL,rz=0)=>K.box(w,h,d,place(x,y,z,0,0,rz),{layer});
  const scanned=(id,x=0,y=0,z=0,s=1)=>K.prop(id,place(x,y,z,.09,0,0,s));
  if(kind==='headland'){
   if(prop==='flag'){box(.055,2.7,.06,0,1.33,0,LAYER.DECK);K.box(.84,.21,.025,place(.35,2.43,0,0,0,-.13),{layer:LAYER.PAINTED,color:[.88,.26,.065]});}
   if(prop==='bench'){box(1.4,.10,.72,0,.83,0,LAYER.DECK);for(const i of [-.55,.55])box(.10,.80,.54,i,.40,0,LAYER.DECK);for(let i=0;i<13;i++)box(.012,.014,i%3?.05:.11,-.55+i*.08,.887,.22,LAYER.TIN);}
   if(prop==='drum'){for(const i of [-.27,.27])K.geometry(Shapes.cylinder(.25,.25,.046,24),place(i,.34,0,0,0,1.57),{layer:LAYER.TIN});K.geometry(Shapes.cylinder(.16,.16,.50,24),place(0,.34,0,0,0,1.57),{layer:LAYER.ROPE});box(.77,.13,.56,0,.065,0,LAYER.DECK);}
   if(prop==='wheel'){box(.12,1.06,.16,0,.53,0,LAYER.TIN);box(.24,.16,.20,0,1,0,LAYER.TIN);}
   if(prop==='lid')box(1.25,.13,1.25,0,.065,0,LAYER.TIN);
   if(prop==='ladder'){for(const i of [-.24,.24])box(.035,2.9,.04,i,1.45,0,LAYER.ROPE);for(let i=0;i<9;i++)box(.52,.055,.06,0,.24+i*.30,0,LAYER.DECK);}
  }else if(kind==='gather'){
   if(!addShoreFind(K,prop))scanned(prop);
  }
  else if(kind==='light'||kind==='vane'||kind==='staff'||kind==='relay'){
   box(.17,2.4,.16,0,1.2,0,LAYER.DECK);box(.29,.22,.28,0,.11,0);
   if(kind==='staff'){for(let i=0;i<12;i++)box(i%3?.10:.18,.027,.025,-.02,.32+i*.15,.094,LAYER.PAINTED);}
   else if(kind==='vane'){box(1.8,.13,.08,0,2.38,0,LAYER.TIN);box(.29,.45,.065,-.69,2.41,0,LAYER.PAINTED);}
   else{box(.82,.08,.58,0,2.25,0);scanned('wooden_lantern_01',0,2.3,0,kind==='relay'?1.5:1.3);}
  }else if(kind==='bench'||kind==='wheel'){scanned('WoodenTable_03');scanned('metal_toolbox',-.25,.84,0,.7);if(kind==='wheel')K.geometry(Shapes.torus(.32,.035),place(.23,1.34,0),{layer:LAYER.TIN});}
  else if(kind==='water'){scanned('wooden_bucket_01');box(.18,1.1,.16,.5,.55,0);box(.65,.14,.14,.32,1.08,0,LAYER.TIN);}
  else if(kind==='locker'){scanned('wooden_crate_02');scanned('metal_toolbox',.16,.55,-.04,.7);}
  else if(kind==='camp'){scanned('wooden_lantern_01');scanned('wooden_bucket_01',.7,0,.1);}
  else if(kind==='board'){box(.08,1.5,.08,-.4,.75,0);box(.08,1.5,.08,.4,.75,0);box(1.0,.62,.05,0,1.25,0,LAYER.PAINTED);box(.9,.05,.08,0,.95,0,LAYER.DECK);}
  else{scanned('wooden_crate_01');box(.38,.05,.28,0,.58,.05,LAYER.PAINTED);scanned('wooden_lantern_01',-.36,.54,0,.7);}
  const geometry=K.build();this.prefabs.set(key,geometry);return geometry;
 }
 mesh(geometry,x,y,z,yaw=0){const m=new Mesh(geometry,this.kit.material);m.position.set(x,y,z);m.rotation.y=yaw;m.castShadow=m.receiveShadow=true;this.app.scene.add(m);return m;}
 // The arrival boat lies across the end of the pier. The ramp and lines use boat-local coordinates.
 moorFirstFerry(){
  const pier=firstPier,boatY=.23,boatZ=pier.z+pier.length/2+3.27;
  this.asset('lagoon_outrigger',pier.x,boatZ,Math.PI/2,1,boatY);
  const slot=this.ferrySlot=this.stream.at(-1);
  slot.when=()=>false;
  const inner=.44,outer=3.49,low=.55,high=pier.top-boatY+.045;
  const span=outer-inner,rise=high-low,tilt=Math.atan2(rise,span);
  const height=x=>low+(x-inner)*rise/span;
  slot.load=async()=>{
   const obj=await this.add(...slot.args),k=new KitBuilder(this.kit,17);
   for(const z of [-.16,.16])k.box(Math.hypot(span,rise),.065,.31,place((inner+outer)/2,(high+low)/2,z,0,0,tilt),{layer:LAYER.DECK});
   for(let x=inner+.2;x<outer;x+=.48)k.box(.055,.028,.61,place(x,height(x)+.045,0,0,0,tilt),{layer:LAYER.DECK});
   for(const side of [-1,1]){
    const line=[];
    for(let i=0;i<=8;i++){
     const t=i/8;
     line.push(new Vector3(.70+2.83*t,.58+.55*t-.94*t*(1-t),side*(2.3-1.56*t)));
    }
    k.rope(line,.019,[.54,.44,.30]);
    k.box(.11,.25,.11,place(3.53,1.13,side*.74),{layer:LAYER.DECK});
   }
   const rig=new Mesh(k.build(),this.kit.material);rig.castShadow=rig.receiveShadow=true;obj.add(rig);
   obj.visible=slot.when();return obj;
  };
  this.ferryDeck=[this.box(pier.x,boatY+low-.075,boatZ,4.4,.12,1.18,0,false,false)];
  // The collision grid supports horizontal treads. Fit four to the same inclined gangplank.
  for(let i=0;i<4;i++){
   const x=inner+(i+.5)*span/4;
   this.ferryDeck.push(this.box(pier.x,boatY+height(x),boatZ-x,.64,.065,span/4+.01,0,false,false));
  }
 }
 async init(){
  this.kit=await loadStallAssets();addVaults(this);hoofTrail(this);
  const occupied=new Set();this.points=[...sites,...resources].map(p=>({...p,y:p.y??this.ground(p.x,p.z)}));
  this.asset('camping-tent',-69,492,1.0,1);
  this.asset('campfire-ring',-65,494,.8,1);
  for(const [x,z] of [[-34,505],[-48,500],[-81,487],[-92,480],[-112,498],[-126,501]])this.mesh(this.prop('headland','flag'),x,this.ground(x,z),z,.6+x*.04);
  for(const p of this.points){
   p.vault=this.gates.some(g=>g.v.cells.some(c=>Math.abs(c.x-p.x)<2&&Math.abs(c.z-p.z)<2));
   const key=p.x+','+p.z;if(occupied.has(key))continue;occupied.add(key);
   if(p.id==='harbor')continue;
   if(p.id==='ferry_return'||p.kind==='ferry'){this.mesh(this.prop('staff'),p.x,p.y,p.z);continue;}
   if(p.kind==='person'){
    const actor=new Vendor({name:p.name,position:new Vector3(p.x,p.y,p.z),character:{url:import.meta.env.BASE_URL+'models/characters/'+(p.id==='tang'?'marta':'joe')+'.glb',idle:'idle_neutral_01',talk:'gestic_talk_neutral_01',greet:'wave_01'}});
    this.app.scene.add(actor.group);this.actors.push(actor);continue;
   }
   if(!['wreck','lookout','canoe'].includes(p.kind))p.mesh=this.mesh(this.prop(p.kind,p.prop),p.x,p.y,p.z);
   if(p.kind==='gather'){
    seatShoreFind(p.mesh,p.prop,this.app.terrainData);
    if(p.prop==='fruit')this.fruitSites.push(p);
   }
   if(p.kind==='light')this.lamps.push({id:p.id,source:this.app.localLights.add({position:new Vector3(p.x,p.y+2.65,p.z),color:new Color(1,.62,.21),range:22,intensity:0,kind:'beacon'})});
  }
  // The imported hut has an open veranda to the south and posts down to -1.5 m.
  const origin=this.ground(1,516)+.16;
  await this.add('palm_thatch_house',1,516,0,1,origin);
  // Heights and openings follow the planks, doorway and four treads in the hut mesh.
  const top=origin+.625;
  this.hutFloor=this.box(1,top-.06,516.315,4.36,.12,3.834,0,true,false);
  // Three timber ends in the house GLB stand 25 mm proud of the planks.
  this.hutFloor.postEnds=[-1.44,1.02,2.08].map(z=>({x:1,z:516+z,yaw:0}));
  this.hutWalls=[];
  for(const [dx,dz,w,d] of [[-2.06,-.22,.14,2.5],[2.06,-.22,.14,2.5],[0,-1.42,4.18,.14],[-1.32,.98,1.50,.12],[1.32,.98,1.50,.12]]){
   this.hutWalls.push(this.box(1+dx,top+.90,516+dz,w,1.8,d));
  }
  for(let i=0;i<4;i++)this.box(1,origin+.065+i*.143-.05,519.03-i*.27,1.52,.10,.28,0,true,false);
  for(const [x,z,s,yaw] of [[-5,524,1.45,.3],[6,525,1.3,2],[9,529,1.8,-.6],[-9,521,1.2,.7]]){
   await this.add('boulder',x,z,yaw,s);
  }
  // Layer broad-leaf runners and grass over the sandy-soil transition behind the hut.
  for(let j=0;j<24;j++){
   const angle=j*2.4,r=5+(j%6)*1.6,x=1+Math.cos(angle)*r,z=516+Math.sin(angle)*r;
   if(Math.abs(x-1)<2.2&&z>516||this.ground(x,z)<2.0)continue;
   this.asset(j%3?'railroad-vine-patch':'grass-clump',x,z,angle,.65+(j%4)*.21);
  }
  for(const a of islands){
   for(let i=0;i<10;i++){
    const t=i*2.399+a.angle, dx=Math.cos(t),dz=Math.sin(t);
    let r=a.r;for(let j=0;j<4;j++)r+=coast(a,a.x+r*dx,a.z+r*dz);
    const x=a.x+dx*(r-1.5),z=a.z+dz*(r-1.5);this.asset('boulder',x,z,t,1+((i*13)%9)*.17);
   }
  }
  for(const [name,x,z,len,yaw] of caves){
   for(let i=0;i<=len;i+=3.2){
    const t=i-len/2,bend=Math.sin(i/len*Math.PI)*1.1;
    const at=(side)=>[x+Math.cos(yaw)*t-Math.sin(yaw)*(side+bend),z+Math.sin(yaw)*t+Math.cos(yaw)*(side+bend)];
    const [cx,cz]=at(0),h=this.ground(cx,cz);
    for(const side of [-2.9,2.9]){const [px,pz]=at(side);const base=Math.min(h,this.ground(px,pz))-.55;this.asset('boulder',px,pz,yaw+.6,[2.5,4.5,2.8],base);}
    this.asset('boulder',cx,cz,yaw+1.57,[4.6,1.7,3.8],h+3.3+.35*Math.sin(i));
   }
  }
  this.asset('saltern_frame',619,-12,.25,1.15);this.asset('saltern_frame',624,13,0,1.0);
  this.asset('palm_thatch_house',586,-37,.3,.88);
  this.asset('rainmill',1364,-667,.55,.75);this.asset('shipwreck-bow',-35,2004,1.05,1.0);
  this.asset('watchtower-scrap',-106,-250,.4,.85);
  this.asset('bulkhead_wheel',1377,-688,0,.6,this.ground(1377,-688)+.9);
  this.moorFirstFerry();
  this.asset('lagoon_outrigger',57.8,-20,.1,.72,.23);this.returnFerrySlot=this.stream.at(-1);
  this.asset('lagoon_outrigger',77,52,-.6,1.2,.23);this.rescueSlot=this.stream.at(-1);
  for(const z of [535,541,547])this.asset('fishing_pier',-10,z,0,.8,1.2);
  // Landmarks: the grounded wreck and its chest in the pine cove, the cape lookout tower, and the two mangrove canoes.
  this.asset('shipwreck-bow',1387,-817,-.85+Math.PI,1.0);this.asset('treasure-chest',1376,-806,-.85+Math.PI,1.0);
  this.asset('watchtower-scrap',-1234,-871,.4,1.0);
  this.asset('lagoon_outrigger',-629,-207,.6,1);this.asset('lagoon_outrigger',-545,-170,.2,1);
  this.box(firstPier.x,firstPier.top-.125,firstPier.z,firstPier.width,.25,firstPier.length,0,true,false);
  detailLandscape(this);this.coastalUpdate=makeCoastalWorks(this);dressWorksites(this);dressCaves(this,caves);
  this.streamNear(0,520);
 }
 build(b,preview=false){
  const p=pieces.find(p=>p.id===b.id),[w,h,d]=p.size,K=new KitBuilder(this.kit,13+b.uid);
  const board=(W,H,D,x,y,z,rot=0,layer=LAYER.DECK)=>K.box(W,H,D,place(x,y,z,0,0,rot),{layer});
  const id=b.id,props={B01:'wooden_crate_01',B05:'wooden_crate_02',B09:'WoodenTable_03',B20:'metal_toolbox',B21:'WoodenTable_03',B22:'wooden_bucket_01',B23:'wooden_bucket_01',B30:'lifebuoy',B33:'wooden_lantern_01',B34:'WoodenTable_03',B35:'wooden_lantern_01',B36:'wooden_crate_01',B37:'wooden_crate_01'};
  const solid=[],block=(dx,dy,dz,W,H,D,walk=false)=>{if(preview)return;const c=Math.cos(b.yaw),s=Math.sin(b.yaw);solid.push(this.box(b.x+c*dx+s*dz,b.y+dy,b.z-s*dx+c*dz,W,H,D,b.yaw,walk,!walk));};
  const root=new Group();root.position.set(b.x,b.y,b.z);root.rotation.y=b.yaw;this.app.scene.add(root);
  const assetId={B02:'camping-tent',B04:'campfire-ring',B31:'flat-bottom-boat'}[id];
  if(assetId){const origin=this.add(assetId,0,0,0,1,0,root);origin.catch(e=>this.errors.push(e.message));}
  else if(id==='B01')addRushBed(K);
  else if(id==='B37'){board(.72,.09,.43,0,.42,0);for(const x of [-.27,.27])for(const z of [-.15,.15])board(.09,.42,.09,x,.21,z);}
  else if(id==='B20'||id==='B21'){for(let j=0;j<3;j++)for(let i=0;i<4;i++)board(.34,.19,.68,(i-1.5)*.35,.1+j*.2,0,0,LAYER.TIN);K.prop('metal_toolbox',place(.16,.62,0,0,0,0,.65));if(id==='B21')board(.22,1.35,.22,-.52,.82,0,0,LAYER.TIN);}
  else if(id==='B22'||id==='B23'){K.prop('wooden_bucket_01',place(0,0,0,0,0,0,id==='B23'?1.7:1));if(id==='B22'){for(const x of [-.36,.36])board(.09,1.3,.09,x,.65,0);board(.9,.1,.6,0,1.23,0);K.geometry(Shapes.cylinder(.23,.09,.3),place(0,1.08,0),{layer:LAYER.TIN});}}
  else if(id==='B33'||id==='B35'){board(.22,h,.22,0,h/2,0);board(.7,.08,.6,0,h,0);K.prop('wooden_lantern_01',place(0,h+.06,0,0,0,0,1.4));}
  else if(props[id])K.prop(props[id],place(0,0,0));
  else if(['B11','B15','B16','B06','B08','B19','B24'].includes(id)){
   for(const x of [-w*.45,w*.45]){board(.13,h,.18,x,h/2,0);block(x,h/2,0,.13,h,.18);}
   board(w,.16,.2,0,h,0);if(id==='B06')K.corrugated(w,d,place(0,h,0));
   if(id==='B08')for(const offset of [-.24,.24])K.rope([new Vector3(-w*.45,h-.1,offset),new Vector3(0,h-.19,offset),new Vector3(w*.45,h-.1,offset)],.013);
   if(id==='B19')for(const level of [.28,.62])board(w,.08,.10,0,h*level,0);
   if(id==='B24')for(const z of [-d*.36,0,d*.36])for(const side of [-1,1])board(.15,h*.94,.19,side*w*.34,h*.47,z,side*-.43);
   if(id==='B16'){
    if(!b.open){for(let i=0;i<7;i++)board(w*.115,h*.88,.09,(i-3)*w*.118,h*.44,0);block(0,h*.44,0,w*.84,h*.88,.11);}
    else{for(let i=0;i<7;i++)board(.09,h*.88,w*.115,-w*.41,h*.44,(i+.5)*w*.118);block(-w*.41,h*.44,w*.42,.11,h*.88,w*.84);}
   }
   if(id==='B15')board(w,h*.36,.16,0,h*.18,0);
  }else if(id==='B18'||id==='B29'||id==='B27'){for(let i=0;i<7;i++){const y=(i+1)*h/7,z=d*(i/7-.43);board(w,.12,d/7+.04,0,y,z);block(0,y,z,w,.12,d/7,true);}}
  else if(['B03','B12','B13','B25','B28','B39'].includes(id)){
   for(let i=0;i<10;i++){const width=id==='B13'?w*(i+1)/10:w,z=(i-4.5)*d/10;board(width,.13,d*.097,0,h,z);if(id==='B13')block(0,h,z,width,.13,d*.101,true);}
   if(id!=='B13')block(0,h,0,w,.13,d,true);
  }else if(id==='B17'){K.corrugated(w,d,place(0,h*.4,0,0,.22));}
  else if(id==='B07'||id==='B38'||id==='B26'){board(.12,h,.12,0,h/2,0);board(w,.3,.05,.18,h-.25,0,0,LAYER.PAINTED);}
  else if(id==='B40'){for(const [x,z] of [[-.32,-.32],[.32,-.32],[-.32,.32],[.32,.32]])board(.07,.46,.07,x,.23,z);board(w,.06,d,0,.03,0);K.geometry(Shapes.torus(.27,.022),place(0,.5,0));for(const [x,z] of [[-.32,.32],[.32,-.32]])K.rope([new Vector3(x,.46,z),new Vector3(0,.5,0)],.012);}
  else{board(w,h,d,0,h/2,0);block(0,h/2,0,w,h,d);}
  if(K.pos.length){root.ownedGeometry=K.build();const m=new Mesh(root.ownedGeometry,this.kit.material);m.castShadow=!preview;m.receiveShadow=true;root.add(m);}
  if(!preview){
   const light=['B04','B33','B35'].includes(id)?this.app.localLights.add({position:new Vector3(b.x,b.y+(id==='B04'?.41:h+.16),b.z),color:new Color(1,.61,.25),range:id==='B35'?34:13,intensity:b.off?0:id==='B35'?18:6,kind:'camp',flicker:id==='B04'?.21:0}):null;
   this.drawn.set(b.uid,{root,solid,light});
  }
  return root;
 }
 demolish(b){const rec=this.drawn.get(b.uid);if(!rec)return;this.app.scene.remove(rec.root);rec.root.ownedGeometry?.dispose();if(rec.light){const sources=this.app.localLights.sources;const index=sources.indexOf(rec.light);if(index>=0)sources.splice(index,1);}for(const c of rec.solid)this.app.colliders.removeBox(c);this.drawn.delete(b.uid);}
 updateFruit(state){
  for(const p of this.fruitSites){
   const picked=(state.cool[p.id]||0)>state.clock;
   if(!!p.picked===picked)continue;
   p.mesh.geometry=this.prop('gather',picked?'fruit-picked':'fruit');
   p.picked=picked;
  }
 }
 update(dt,state,player){
  this.updateFruit(state);
  for(const deck of this.ferryDeck)deck.walkable=!!this.ferrySlot.obj?.visible;
  this.coastalUpdate(state);this.slipLayers.forEach((m,i)=>m.visible=state.has(['keel','planks','seams','launch'][i])&&!state.has('launch'));
  for(const [l,b] of this.beaconMeshes)b.visible=state.has(l.id)&&(state.ending!=='stay'||Math.sin(state.clock*2+l.source.phase)>.2);
  this.state=state;for(const gate of this.gates)gate.collider.solid=!state.has(gate.v.gate);
  for(const a of this.actors)a.update(dt,player.position);
  for(const l of this.lamps)l.source.intensity=state.has(l.id)?(state.ending==='stay'?8+10*Math.max(0,Math.sin(state.clock*2+l.source.phase)):12):0;
 }
}
