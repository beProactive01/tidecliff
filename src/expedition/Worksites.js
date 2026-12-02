import {landings} from './Trails.js';
import {wildlifeClues} from './Route.js';
import {Mesh,Vector3,Color,BufferGeometry,Float32BufferAttribute} from '../engine/index.js';
import {KitBuilder,LAYER,Shapes,place} from '../game/StallKit.js';
import {standard} from '../materials/Materials.js';
const tau=Math.PI*2;
function paint(art,kit,x,z,y=art.ground(x,z),yaw=0){return art.mesh(kit.build(),x,y,z,yaw);}
// Fixed piers and stair supports reach the bed at the foot of each post, including on slopes.
function pile(art,kit,x,z,y,yaw,dx,dz,top,width){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const bottom=Math.min(top-.08,art.ground(x+c*dx+s*dz,z-s*dx+c*dz)-y-.12);
 kit.box(width,top-bottom,width,place(dx,(top+bottom)/2,dz),{layer:LAYER.DECK});
}
export function dressWorksites(art){
 const kit=()=>new KitBuilder(art.kit,173),plank=(k,w,h,d,x,y,z,layer=LAYER.DECK)=>k.box(w,h,d,place(x,y,z),{layer});
 for(const d of landings()){
  const K=kit();
  for(let i=0;i<42;i++)plank(K,2.0,.12,.27,0,-.06,-1+i*.285);
  for(const t of [0,3,6,9])for(const x of [-.88,.88]){
   pile(art,K,d.x,d.z,1.05,d.yaw,x,t,.8,.17);
   if(t<9)K.rope([new Vector3(x,.7,t),new Vector3(x,.47,t+1.5),new Vector3(x,.7,t+3)],.016);
  }
  K.prop('wooden_lantern_01',place(-.85,.81,0,0,0,0,.75));
  K.prop('lifebuoy',place(.88,.46,1.1,0,Math.PI/2,0,.8));paint(art,K,d.x,d.z,1.05,d.yaw);
  art.box(d.x+d.dx*4.7,1.00,d.z+d.dz*4.7,2,.16,12,d.yaw,true,false);
  for(let j=1;j<=5;j++)art.box(d.x-d.dx*(1+j*.39),1.01-j*.13,d.z-d.dz*(1+j*.39),1.5,.22,.55,d.yaw,true,false);
  const ramp=kit();
  for(let j=1;j<=5;j++){
   plank(ramp,1.5,.16,.42,0,-j*.13,-1-j*.39);
   for(const side of [-.6,.6])pile(art,ramp,d.x,d.z,1.05,d.yaw,side,-1-j*.39,-j*.13-.08,.13);
  }
  paint(art,ramp,d.x,d.z,1.05,d.yaw);
  art.points.push({...d,kind:'dock',y:1.05});
 }
 for(const clue of wildlifeClues){
  const {id,x,z}=clue,hoof=id==='tracks-boar'||id==='tracks-goat';
  for(let j=0;j<7;j++){const xx=x+Math.sin(j*.95)*.22+j*.23,zz=z+j*.43,K=kit();
   for(const side of [-1,1])K.geometry(Shapes.sphere(.073),place(side*.049,.005,side*.061,0,0,0,hoof?1:.72),{layer:LAYER.PLAIN,color:[.18,.13,.07]});
   const holder=paint(art,K,xx,zz);holder.scale.y=.16;
  }
  art.points.push({...clue,y:art.ground(x,z)});
 }
 const bridge=(x,z,yaw,L)=>{
  const h=Math.max(art.ground(x-Math.sin(yaw)*L/2,z-Math.cos(yaw)*L/2),art.ground(x+Math.sin(yaw)*L/2,z+Math.cos(yaw)*L/2))+.35;
  const K=kit(),count=Math.ceil(L/.34),sag=i=>-.85*Math.sin(Math.PI*i);
  for(let i=0;i<count;i++){const f=i/(count-1),local=(f-.5)*L;plank(K,1.55,.14,L/count*.95,0,sag(f),local);
   art.box(x+local*Math.sin(yaw),h+sag(f),z+local*Math.cos(yaw),1.54,.14,L/count+.13,yaw,true,false);}
  for(const side of [-.8,.8]){
   const pts=[];for(let i=0;i<=12;i++){const f=i/12,local=(f-.5)*L;pts.push(new Vector3(side,sag(f)+.98,local));K.rope([new Vector3(side,sag(f),local),new Vector3(side,sag(f)+.98,local)],.011);}
   K.rope(pts,.028);for(const end of [-1,1])pile(art,K,x,z,h,yaw,side,end*L/2,1.23,.18);
  }
  paint(art,K,x,z,h,yaw);
 };
 bridge(1278,-761,.22,15);
 // Twin narrow curtains use staggered wet channels, animated ripples and an aerated toe pool.
 const flow=standard({name:'瀑布水帘',side:'double',roughness:.19,metalness:.08,transparent:true,opacity:.78,depthWrite:false,
  surface:`let bands=sin(in.uv.x*103.+sin(in.uv.y*4.+frame.time*2.))*0.5+0.5;
  let foam=smoothstep(.25,.89,bands+.2*sin(in.uv.y*100.+frame.time*15.));s.albedo=mix(vec3f(.028,.17,.17),vec3f(.66,.82,.77),foam*.73);s.roughness=.13+foam*.34;`});
 const falls=(x,z,h,w)=>{
  const positions=[],uv=[],idx=[];
  for(let j=0;j<=12;j++)for(let i=0;i<=10;i++){const u=i/10,v=j/12;positions.push((u-.5)*w*(1+v*.24),h*(1-v),.22*Math.sin(v*3.14)+.055*Math.sin(u*16+v*5));uv.push(u,v);if(i&&j){const q=j*11+i;idx.push(q-12,q-1,q,q-12,q,q-11);}}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  const m=new Mesh(g,flow);m.position.set(x,art.ground(x,z)+.04,z);art.app.scene.add(m);
  art.asset('boulder',x,z-1.5,.4,[w*1.2,h*1.2,2.8],Math.min(m.position.y,art.ground(x,z-1.5))-.2);
 };
 falls(1301,-525,4.4,1.45);falls(1305,-525,3.65,1.08);
 const gear=kit();for(let i=0;i<12;i++){const t=tau*i/12;gear.box(.1,.17,.16,place(.50*Math.cos(t),1.1+.50*Math.sin(t),0,0,0,t),{layer:LAYER.TIN});}
 plank(gear,.22,1.16,.22,0,.58,-.21);
 plank(gear,.14,.14,.36,0,1.1,-.10,LAYER.TIN);
 for(const tilt of [0,Math.PI/2])gear.box(.89,.055,.08,place(0,1.1,0,0,0,tilt),{layer:LAYER.TIN});
 gear.geometry(Shapes.torus(.44,.065,10,32),place(0,1.1,0),{layer:LAYER.TIN});paint(art,gear,-101,-248);
 const dockline=kit();dockline.rope([new Vector3(0,0,0),new Vector3(2,-1,4),new Vector3(5,-2,9)],.038,[.88,.73,.21]);paint(art,dockline,39,39,-.5);
 art.asset('cold-war-bunker-corridor-straight',30,49,Math.PI/2,1,art.ground(30,49));
 art.asset('cold-war-bunker-control-room',26,49,Math.PI/2,1,art.ground(26,49));
 // A low limestone lip leaves open exits along both sides of the underwater archive.
 for(const [x,z] of [[25,54],[33,47]]){art.asset('boulder',x-2.5,z,.4,[2.7,3,2.5]);art.asset('boulder',x+2.5,z,2,[2.7,3,2.5]);}
 art.slipLayers=[];
 for(let phase=0;phase<4;phase++){const K=kit();
  if(phase===0){
   for(const dz of [-1.65,1.65]){
    plank(K,1.2,.16,.23,0,.16,dz);
    for(const dx of [-.47,.47])pile(art,K,45,-61,art.ground(45,-61),0,dx,dz,.12,.17);
   }
   plank(K,.22,.23,4.7,0,.35,0);for(let j=-2;j<=2;j++)plank(K,1.69,.12,.11,0,.55,j*.74);}
  if(phase===1)for(const x of [-.82,.82])for(let k=0;k<3;k++)plank(K,.09,.15,4.3-k*.14,x,.52+k*.14,0);
  if(phase===2){for(const dz of [-.53,.53])plank(K,1.64,.10,.65,0,.64,dz);
   K.coil(.10,.69,.53,.26,5,.021);K.prop('wooden_bucket_01',place(-.18,.69-K.bounds('wooden_bucket_01').min[1]*.76,-.53,0,0,0,.76));}
  if(phase===3)plank(K,.1,.88,.47,0,.38,2.09,LAYER.PAINTED);
  art.slipLayers.push(paint(art,K,45,-61));
 }
 art.beaconMeshes=[];
 for(const l of art.lamps){const loc=l.source.position;
  const bulb=new Mesh(Shapes.sphere(.11),standard({emissive:new Color(1,.51,.15),emissiveIntensity:4,color:new Color(1,.75,.32),roughness:.27}));bulb.position.copy(loc);art.app.scene.add(bulb);art.beaconMeshes.push([l,bulb]);}
}

export function dressCaves(art,caves){
 for(const [index,[name,x,z,length,yaw]] of caves.entries()){
  const base=art.ground(x,z),kit=new KitBuilder(art.kit,214+index);
  const beam=(w,h,d,cx,cy,cz,layer=LAYER.DECK,tilt=0)=>kit.box(w,h,d,place(cx,cy,cz,0,0,tilt),{layer});
  const rope=(pts,thick=.023)=>kit.rope(pts.map(p=>new Vector3(...p)),thick);
  const floor=(dx,dz,y,w,h,d,a=0)=>art.box(x+dx,base+y,z+dz,w,h,d,a,true,false);
  if(index===0){
   // Roots frame a low passage and a separate standing-height return.
   for(let j=0;j<12;j++){const f=j/11;rope([[-1.8+f*1.3,3.1,-2.8],[-1.3+f,2.6,-2.6],[f-.8,1.54+f*.4,-2.3],[f+.3,1.52,-1.8]],.07+(j%3)*.013);}
   beam(2.5,.53,1.6,-.47,1.63,-2.4);art.box(x-.47,base+1.63,z-2.4,2.5,.53,1.6);
  }else if(index===1){
   // Return by the spiral steps or interact with the rope hoist above and below.
   const tower=4.2;for(const dx of [-1.6,1.6])beam(.19,tower,.22,dx,tower/2,0);beam(3.6,.22,.26,0,tower,0);
   rope([[0,tower,0],[.08,2.2,.15],[.12,.25,.24]],.055);kit.coil(.2,.15,.31,.33,6,.04);
   for(let j=0;j<25;j++){const a=j*.22,dx=3.35*Math.cos(a),dz=3.35*Math.sin(a),h=.17*j;
    kit.box(1.45,.16,.94,place(dx,h,dz,-a),{layer:LAYER.DECK});pile(art,kit,x,z,base,0,dx,dz,h-.08,.17);floor(dx,dz,h,1.45,.16,.94,-a);}
   beam(2.9,.18,1.3,1.55,4.04,-1.36);for(const dx of [.4,2.7])pile(art,kit,x,z,base,0,dx,-1.36,3.95,.2);floor(1.55,-1.36,4.04,2.9,.18,1.3);
   art.points.push({id:'shaft-hoist',name:'拉着绳子上去',kind:'hoist',x:x+.1,y:base,z:z+.24,top:false},
    {id:'shaft-hoist-top',name:'拉着绳子下去',kind:'hoist',x:x+1.55,y:base+4.18,z:z-1.36,top:true});
  }else if(index===2){
   for(let i=0;i<15;i++)beam(i%3?.14:.31,.039,.035,-1.35,.18+i*.14,1.32,LAYER.PAINTED);
   beam(.15,2.4,.15,-1.35,1.14,1.36);rope([[-3,.4,3],[-.4,.29,4],[3,.49,3.2]]);
  }else if(index===3||index===7){
   const deep=index===7;
   const bottom=Math.max(2,-base+.12);for(const dx of [-3.7,3.8]){rope([[dx,.16,-2],[dx+.18,bottom*.44,-2.1],[dx,bottom,-2.15]],.034);kit.prop('lifebuoy',place(dx,bottom,-2.15,0,1.57,0,.64));}
   rope([[-3.7,.4,-2],[0,.27,1.1],[3.8,.4,-2]],.037);
   if(deep){art.asset('shipwreck-bow',x+8,z+3,-.7,.62);art.asset('treasure-chest',x-2.1,z+1.8,.47,.60);}
  }else if(index===4){
   for(let j=0;j<12;j++){const h=.21+j*.16;beam(1.3,.12,.43,-2.45,h,(j-5)*.41);pile(art,kit,x,z,base,0,-2.45,(j-5)*.41,h-.06,.16);floor(-2.45,(j-5)*.41,h,1.3,.12,.43);}
   kit.prop('wooden_bucket_01',place(-1.7,art.ground(x-1.7,z+1.6)-base-kit.bounds('wooden_bucket_01').min[1],1.6));rope([[-2.98,1.18,-2.4],[-2.98,1.94,0],[-2.98,3.02,2.4]]);
  }else if(index===5){
   for(const dx of [-3.4,0,3.4]){for(const side of [-1,1])beam(.20,2.9,.25,dx+side*1.44,1.4,2.2,LAYER.DECK,side*.04);beam(3.2,.27,.28,dx,2.81,2.2);}
   for(let j=0;j<5;j++)for(let i=0;i<9;i++){const a=(i+.45*(j%2))*.61;kit.box(.36,.19,.39,place(2+Math.cos(a)*.93,.14+j*.2,-1.9+Math.sin(a)*.93,-a),{layer:LAYER.WALL,color:[.62,.32,.20]});}
  }else{
   for(const side of [-1,1]){const dx=side*5.6;beam(.13,2.6,.13,dx,1.3,1.4);rope([[dx,2.4,1.4],[dx+side*.5,2.25,1.35],[dx+side*1.3,2.3,1.47]]);for(let j=0;j<3;j++)beam(.21,.34+j*.07,.04,dx+side*(.33+j*.31),2.14,1.4,LAYER.PAINTED,side*.28);}
  }
  paint(art,kit,x,z,base);
 }
}
