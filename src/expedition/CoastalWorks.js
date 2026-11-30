import {channel} from './Pilotage.js';
import {crossings} from './Crossings.js';
import {KitBuilder,LAYER,Shapes,place} from '../game/StallKit.js';
import {Mesh,Vector3,Color,BoxGeometry} from '../engine/index.js';
import {standard} from '../materials/Materials.js';
import {campAnchors} from './Camp.js';
import {restored} from './CoastalSurvey.js';
import {saltWaterLevel} from './FieldOperations.js';

export function makeCoastalWorks(art){
 const animated=[];
 const buoyBody=new BoxGeometry(.36,.32,.33);
 const buoyLens=standard({name:'出港浮灯红玻璃',color:new Color(.33,.05,.018),surface:'s.emissive=vec3f(2.8,.23,.035)*(.45+.55*pow(.5+.5*sin(frame.time*2.8),3.0));'});
 const build=(x,z,parts,y=art.ground(x,z),yaw=0)=>{
  const kit=new KitBuilder(art.kit,Math.round(Math.abs(x-z))+1);
  const board=(w,h,d,a,b,c,layer=LAYER.DECK)=>kit.box(w,h,d,place(a,b,c),{layer});
  parts(kit,board);
  return art.mesh(kit.build(),x,y,z,yaw);
 };
 const water=standard({name:'盐田浅卤',color:new Color(.31,.57,.49),roughness:.19,metalness:.18,
  surface:'s.albedo *= .94+.06*sin(in.P.x*3.4+in.P.z*4.1+frame.time*.55);'});
 for(const [i,[x,z]] of channel.entries()){
  if(i===0||i===3)continue;
  const post=build(x,z,(k,b)=>{
   k.geometry(Shapes.cylinder(.36,.53,.9,16),place(0,.1,0),{layer:LAYER.PAINTED,color:[.72,.23,.09]});
   b(.09,1.78,.09,0,.98,0,LAYER.TIN);b(.58,.20,.10,0,1.8,0,LAYER.PAINTED);
   k.prop('wooden_lantern_01',place(0,1.93,0,0,0,0,.74));
  },.15);
  const lens=new Mesh(buoyBody,buoyLens);lens.position.y=2.03;post.add(lens);
  const beacon=art.app.localLights.add({position:new Vector3(x,2.5,z),color:new Color(1,.27,.10),range:12,intensity:0,kind:'beacon'});
  animated.push(s=>{lens.visible=beacon.enabled=s.has('launch');beacon.intensity=5+12*Math.pow(.5+.5*Math.sin(s.clock*2.8+i*.4),3);post.position.y=.13+.46*Math.sin(s.clock/84)+.09*Math.sin(s.clock*1.2+i);post.rotation.z=.035*Math.sin(s.clock*.9+i);});
 }
 for(let row=0;row<2;row++)for(let col=0;col<3;col++){
  const x=630+col*5,z=10+row*4.8,h=art.ground(x,z)+.2;
  build(x,z,(k,b)=>{for(const i of [-1,1]){b(.21,.35,4.5,i*2.38,.05,0);b(4.9,.31,.17,0,.05,i*2.17);}
   for(let j=0;j<8;j++)b(.12,.06,.12,-2.1+j*.54,.21,2.17,LAYER.TIN);},h);
  const sheet=new Mesh(new BoxGeometry(4.66,.07,4.18),water);sheet.position.set(x,h-.10,z);art.app.scene.add(sheet);
  animated.push(s=>{sheet.position.y=h+saltWaterLevel(s);});
 }
 // At Black Cape the side sump, gauge float and stair at the isolation grille respond to the pump.
 const floor=art.app.terrainData.vaultFloors.cape;
 const sump=new Mesh(new BoxGeometry(3.4,.07,3.66),standard({name:'机房积水',color:new Color(.045,.12,.10),roughness:.23,metalness:.22}));
 sump.position.set(-1039,floor+.69,-677);art.app.scene.add(sump);
 const float=build(-1038.1,-677.9,(k,b)=>{b(.08,.62,.08,0,.32,0,LAYER.TIN);k.prop('lifebuoy',place(0,.02,0,0,0,0,.33));},floor+.7);
 animated.push(s=>{const h=s.has('pump')?.045:.69;sump.position.y=floor+h;float.position.y=floor+h+.03;});
 build(643,6.2,(k,b)=>{for(const side of [-1,1])b(.14,1.35,.14,side*.55,.66,0);
  b(1.28,.14,.18,0,1.35,0);k.geometry(Shapes.torus(.30,.038),place(0,1.65,0),{layer:LAYER.TIN});});
 for(let i=0;i<3;i++){
  const x=627.3,z=9+i*2.7;
  build(x,z,(k,b)=>{for(let j=0;j<13;j++){const t=j*2.4,r=.12+.052*(j%7);
   k.geometry(Shapes.sphere(.29),place(Math.cos(t)*r,.10+.11*Math.sin(j*.73),Math.sin(t)*r,t),{layer:LAYER.PLAIN,color:[.82,.81,.73]});}});
 }
 for(const span of crossings){
  const {x,z,yaw}=span;
  for(const end of [-1,1]){
   const wx=x+end*Math.sin(yaw)*4,wz=z+end*Math.cos(yaw)*4;
   build(wx,wz,(k,b)=>{b(2.2,.3,1.15,0,-.04,0,LAYER.WALL);for(const side of [-1,1])b(.14,.87,.16,side*.94,.38,0);
    k.rope([new Vector3(-.94,.72,0),new Vector3(-.91,.35,-end*.71),new Vector3(-.65,-.61,-end*.95)],.034);},art.ground(wx,wz),yaw);
  }
 }
 for(const [x,z] of campAnchors){
  build(x,z,(k,b)=>{b(.7,.36,.8,0,.18,0,LAYER.WALL);
   k.geometry(Shapes.torus(.20,.036),place(0,.47,0),{layer:LAYER.TIN});k.coil(.48,.08,0,.24,4,.018);});
  art.points.push({id:'seat-'+x,name:'可系绳的刻槽石座',kind:'stone-seat',x,z,y:art.ground(x,z)});
 }
 for(const [x,z,angle] of [[-298,918,.91],[-1020,820,.91],[-831,818,1.17]]){
  const h=art.ground(x,z);
  build(x,z,(k,b)=>{for(const side of [-1,1]){b(.26,4.1,.29,side*1.45,2.04,0);b(.15,3.7,.18,side*1.35,1.86,.9);}
   b(3.5,.3,.36,0,3.87,0);k.geometry(Shapes.torus(.57,.078,10,32),place(0,3.46,0),{layer:LAYER.TIN});
   k.rope([new Vector3(0,3.65,-.4),new Vector3(-.1,2.8,-4),new Vector3(-.15,2.8,-8)],.034);},h,angle);
  const bucket=build(x,z,(k,b)=>{for(const side of [-1,1])b(.1,.68,1.3,side*.6,.35,0);b(1.25,.12,1.3,0,0,0);
   for(const side of [-1,1])k.rope([new Vector3(side*.6,.6,0),new Vector3(0,2,0)],.035);},h+.2,angle);
  animated.push(s=>{bucket.position.y=h+(restored(s,'west')?.65+.22*Math.sin(s.clock*.4):.2);});
 }
 for(const [x,z] of [[1087,1468],[1238,786]]){
  build(x,z,(k,b)=>{for(const side of [-1,1]){b(.2,.64,1.8,side*.74,.31,0,LAYER.WALL);b(1.6,.64,.18,0,.31,side*.83,LAYER.WALL);}
   k.geometry(Shapes.cylinder(.16,.18,1.4),place(-.84,.73,0),{layer:LAYER.TIN});b(.47,.16,.17,-.64,1.33,0,LAYER.TIN);});
  const pool=new Mesh(new BoxGeometry(1.28,.05,1.4),water);pool.position.set(x,art.ground(x,z)+.44,z);art.app.scene.add(pool);animated.push(s=>pool.visible=restored(s,'east'));
 }
 for(const [x,z] of [[209,1866],[-42,1995],[202,1934]]){
  const h=art.ground(x,z);
  build(x,z,(k,b)=>{b(.15,5,.14,0,2.5,0);b(1.45,.11,.13,0,4.82,0);k.rope([new Vector3(-.52,.4,.02),new Vector3(-.53,4.81,.02)],.022);},h);
  const flag=build(x,z,(k,b)=>{for(let i=0;i<8;i++){const len=.87-i*.075;k.box(.14,len,.027,place(i*.125,-len/2,.07*Math.sin(i)),{layer:LAYER.PAINTED,color:i<4?[.87,.42,.14]:[.91,.82,.53]});}},h);
  animated.push(s=>{flag.visible=restored(s,'reef');flag.position.y=h+4.74;flag.rotation.y=.25*Math.sin(s.clock*1.4);});
 }
 const relay=new Mesh(new BoxGeometry(.25,.30,.18),standard({name:'回灯玻璃',color:new Color(.14,.23,.24),surface:'s.emissive=vec3f(.62,1.12,1.45)*pow(.5+.5*sin(frame.time*2.3),4.0);'}));
 relay.position.set(51,art.ground(51,-69)+2.5,-69);art.app.scene.add(relay);
 const relayLight=art.app.localLights.add({position:relay.position,color:new Color(.74,.93,1),range:24,intensity:0,kind:'beacon'});
 animated.push(s=>{relay.visible=relayLight.enabled=s.has('shen_reply');relayLight.intensity=5+12*Math.pow(Math.max(0,Math.sin(s.clock*2.3)),4);});
 return s=>{for(const update of animated)update(s);};
}
