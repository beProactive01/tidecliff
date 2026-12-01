import {shapeCoastalReefGardens} from './CoastalReefGardens.js';
import {cutCoralCanyon} from './CoralCanyon.js';
import {cutSunkenReef} from './SunkenReef.js';
import {layFoundations} from './Foundations.js';
import {cutCrossings} from './Crossings.js';
import {excavate} from './Vaults.js';
// The coastal outline is shared by terrain, planting, navigation and the chart.
export const islands = [
 ['first','初望屿',0,484,56,12],['salt','盐叶岛',615,0,136,26],['mangrove','红树屿',-670,-210,136,22],
 ['pine','松脊岛',1240,-650,324.3,94],['reef','南礁岛',65,1680,324.3,78],['cape','黑岬岛',-1150,-780,324.3,125],
 ['west','长风岛',-1015,885,324.3*Math.sqrt(8),238],['east','雾岭岛',1110,940,324.3*Math.sqrt(5),185]
].map(([id,name,x,z,r,height],i)=>({id,name,x,z,r,height,angle:i*1.43,extent:id==='first'?170:r*1.22,beach:Math.min(14,r*.19)}));
// Hidden coves cut into the coast away from every dock and route site: [island, angle from the centre (rad), half-width (rad), depth (m)].
export const COVES=[['mangrove',-1.9,.26,46],['pine',-.85,.22,60],['reef',2.45,.24,55],['cape',-1.55,.24,58]];
// Sea stacks rising from the shelf off the windward cliffs: [x, z, radius, peak height above the sea].
export const STACKS=[[-1350,-1053,13,24],[-1318,-1076,9,15],[1071,-282,12,21],[976,-323,7,11],[-78,1371,11,19],[-58,1349,6,9]];
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const bump=(u,v,cu,cv,s)=>Math.exp(-((u-cu)**2+(v-cv)**2)/(2*s*s));
export function coast(a,x,z) {
 const dx=x-a.x,dz=z-a.z,t=Math.atan2(dz,dx)-a.angle;
 const cove=a.id==='first'?7*Math.exp(-((dx-1)**2/200))*Math.max(0,dz/a.r):0;
 let bays=0;for(const [id,angle,width,depth] of COVES)if(id===a.id)bays+=depth*Math.exp(-((angleDelta(Math.atan2(dz,dx),angle)/width)**2));
 // The headland grows west of the original anchorage; the eastern tide staff and south reef share their original shoreline.
 const radius=Math.hypot(dx,dz);
 const headland=a.id==='first'&&radius>0?94*Math.max(0,(-dx-.22*dz)/radius)**2:0;
 return headland+a.r*(1+.095*Math.cos(t*3)+.062*Math.sin(t*5)+.034*Math.cos(t*8))-radius-cove-bays;
}
export function islandAt(x,z,padding=0) {
 for(const a of islands) if(Math.abs(x-a.x)<a.extent+padding && Math.abs(z-a.z)<a.extent+padding && coast(a,x,z)>-padding) return a;
}
const clamp=v=>Math.max(0,Math.min(1,v));
export function islandHeight(a,x,z,d=coast(a,x,z)) {
 if(d<=0){
  const base=d*.34-d*d*.0016;
  // A turquoise lagoon on the south-west shelf of the reef island: a sand floor about two metres down inside its COVES bay.
  let lagoon=0;
  if(a.id==='reef'){const c=v=>Math.max(0,Math.min(1,v));lagoon=Math.exp(-((angleDelta(Math.atan2(z-a.z,x-a.x),2.45)/.33)**2))*c((d+70)/15)*c((-d-6)/6);}
  const shelf=Math.sin(Math.PI*Math.max(0,Math.min(52,-d-3))/52)**2;
  const rim=.5+.5*Math.cos(x*.12+Math.sin(z*.094)*2+a.angle);
  const deep=(d> -3||d< -55)?Math.max(-70,base):Math.max(-70,base+shelf*(rim*3.8+.65*Math.sin(z*.51+x*.37)));
  return lagoon>.02?deep+lagoon*((-2.4+.4*Math.sin(x*.21)*Math.cos(z*.17))-deep):deep;
 }
 const u=(x-a.x)/a.r, v=(z-a.z)/a.r, t=clamp((d-a.beach)/(.78*a.r));
 const ridge= .63+.26*Math.sin(7*u+2*Math.sin(3*v)+a.angle)*Math.cos(4*v)+.13*Math.sin(15*v+3*u);
 const channel=Math.exp(-Math.pow((v-.28*Math.sin(4*u+a.angle))*8,2));
 let h=Math.min(d,a.beach)*.17 + a.height*t*(1.65-.65*t)*(ridge-.34*channel)
  + Math.min(1,t*5)*(.55*Math.sin(x*.27)*Math.cos(z*.33)+.45*Math.sin(x*.71+z*.27));
 if(a.height>=70&&t>0){
  // Braided ravines run between wind-cut spurs. Their entrances taper into the beach apron.
  const gorge=v+.28*Math.sin(5.6*u+a.angle)+.11*Math.sin(13*u-a.angle);
  const fork=gorge-.25*Math.sin(3.5*u+.72);
  const apron=t*t*(3-2*t);
  const spurs=Math.max(0,Math.cos(9*u+3*Math.sin(5*v)+a.angle));
  h+=a.height*apron*(.17*spurs*spurs-.22*Math.exp(-gorge*gorge*190)-.11*Math.exp(-fork*fork*280));
  h=Math.max(2.35,h);
 }
 if(t>0&&a.id==='west'){
  const escarpment=Math.sin(u*7+.9*Math.cos(v*5));
  h+=a.height*t*t*.12*(Math.tanh(escarpment*8)+.4*Math.cos(v*9));
 }
 if(t>0&&a.id==='east'){
  const run=v+.33*Math.sin(4*u+.5);
  h-=a.height*t*.16*Math.exp(-run*run*80);
 }
 if(t>0&&a.id==='salt'){
  // Narrow retaining banks separate the abandoned salt beds.
  const terrace=Math.floor(h/1.24)*1.24;
  h+=(terrace-h)*.65*clamp(t*4);
 }
 if(t>0&&a.id==='pine'){
  // A rock garden of volcanic pinnacles on the northern plateau and the south-east spur, clear of the cable and rain-gauge sites.
  const apron=clamp((t-.3)/.25);
  h+=apron*(30*bump(u,v,-.15,-.72,.045)+24*bump(u,v,.04,-.66,.035)+18*bump(u,v,-.32,-.62,.04)+26*bump(u,v,.62,.55,.05)+17*bump(u,v,.72,.40,.035)+21*bump(u,v,-.55,.62,.045));
 }
 if(t>0&&a.id==='cape'){
  // The western interior rises in broad mesa steps; the eastern shore, where the machinery sits, keeps its slopes.
  const west=clamp(-u/.35)*clamp((t-.35)/.25),step=9,layer=Math.floor(h/step),within=h/step-layer;
  h+=west*((layer+within*within*(3-2*within))*step-h)*.7;
 }
 if(t>0&&a.id==='mangrove'){
  // A tidal creek winds through the mangrove flat; its bed sits a little over a metre below the banks.
  const run=v-.15*Math.sin(6*u+1.2);
  h-=2.4*clamp((t-.08)/.2)*Math.exp(-(run*run)/.0045);
 }
 if(a.id==='first'&&x< -43){
  const west=clamp((-x-43)/34)*t;
  const ridge=13*Math.exp(-((x+100)**2/590+(z-459)**2/460));
  const creek=5*Math.exp(-((z-483-6*Math.sin(x*.075))**2)/66);
  h+=west*(ridge-creek+3);
 }
 if((a.height>=70 || (a.id==='first'&&x< -43)) && h>4.5 && d>a.beach*1.4){
  // Inland shelves cut across the existing spurs, leaving the beach apron intact.
  const apron=clamp((d-a.beach*1.4)/23)*clamp((h-4.5)/11);
  const fold=Math.sin(x*.069+z*.046+1.1*Math.sin(z*.027+a.angle));
  const gullies=Math.max(0,(Math.cos(x*.174-z*.097+1.65*Math.sin(z*.043-a.angle))-.65)/.35);
  const bedding=(h+x*.036-z*.027+2.1*fold)/6.2;
  const layer=Math.floor(bedding), within=bedding-layer;
  const ledge=clamp((within-.24)/.62);
  const stepped=layer+ledge*ledge*(3-2*ledge);
  h+=apron*((stepped-bedding)*3.2+fold*.66-gullies*gullies*1.36);
 }
 if(a.id==='first'){const f=clamp((11-Math.hypot(x-1,z-516))/6);h+=(2.6-h)*f*f*(3-2*f);}
 return h;
}
// Override only the offshore terrain after mainland erosion; leave original mainland intact.
export function growArchipelago(t) {
 // Embed the complete upstream metre grid exactly, then add the offshore survey sheets.
 const original=t.res;const n=original*2;
 for(const field of ['heights','rock','sand','gully','scarp','path','seagrass','rubble']){
  const old=t[field],map=new old.constructor(n*n);
  if(field==='heights')map.fill(-90);if(field==='sand')map.fill(255);
  for(let j=0;j<original;j++)map.set(old.subarray(j*original,(j+1)*original),(j+original/2)*n+original/2);
  t[field]=map;
 }
 t.res=n;t.size=n;t.origin=-n/2;t.texel=1;
 const H=t.heights;
 const o=t.origin;
 for(const a of islands) {
  const reach=Math.ceil(a.extent+85);
  for(let j=Math.max(0,Math.floor(a.z-reach-o));j<Math.min(n,a.z+reach-o);j++)
   for(let i=Math.max(0,Math.floor(a.x-reach-o));i<Math.min(n,a.x+reach-o);i++){
    const x=o+i+.5,z=o+j+.5,d=coast(a,x,z),k=j*n+i;
    if(d < -84) continue;
    const h=islandHeight(a,x,z,d);
    if(h<=H[k]) continue;
    H[k]=h;
    const shoulder=a.id==='first'?Math.max(0,1-Math.hypot(x-1,(z-526)*.62)/12)*11:0;
    const behind=clamp((d-a.beach*.77-shoulder)/(a.beach*.57));
    t.sand[k]=Math.round(255*(1-behind));
    const steep=behind ? Math.hypot(islandHeight(a,x+1,z)-h,islandHeight(a,x,z+1)-h):0;
    t.rock[k]=behind*clamp((steep-.55)*1.6);
    if(h<-.85&&h> -16){
     const patch=.5+.5*Math.sin(x*.093+Math.sin(z*.13)*1.9)*Math.cos(z*.08+a.angle);
     // Thin grass at the edges of migrating sand fingers. Higher-frequency
     // breaks prevent a continuous dark lawn down the entire reef face.
     const finger=.5+.5*Math.sin(x*.41+1.45*Math.sin(z*.17+a.angle));
     const channel=a.id==='first'&&z>538&&z<565 ? clamp((Math.abs(x-(.9+.09*(z-552)))-1)/2.8) : 1;
     t.seagrass[k]=Math.round(184*clamp((patch-.54)*2.8)*(.48+.52*finger)*clamp(-h-1)*channel);
     t.rubble[k]=Math.round(210*clamp((.55-patch)*2.5)*clamp((-h-2)*.4));
    }
    t.scarp[k]=Math.round(255*behind*clamp(steep-.75));t.gully[k]=0;
   }
 }
 for(const [sx,sz,r,peak] of STACKS){
  // Each stack is a steep cone from the shelf; sand only skirts the waterline.
  const reach=Math.ceil(r*1.6+2);
  for(let j=Math.max(0,Math.floor(sz-reach-o));j<Math.min(n,sz+reach-o);j++)
   for(let i=Math.max(0,Math.floor(sx-reach-o));i<Math.min(n,sx+reach-o);i++){
    const x=o+i+.5,z=o+j+.5,k=j*n+i,d=Math.hypot(x-sx,z-sz);
    if(d>r*1.6)continue;
    const h=peak*Math.exp(-3*(d/(r*1.3))**2)-1.6;
    if(h<=H[k])continue;
    H[k]=h;t.sand[k]=h<1.2?255:0;t.rock[k]=h<1.2?0:1;t.scarp[k]=0;t.gully[k]=0;
   }
 }
 layFoundations(t);cutCrossings(t);excavate(t);
 cutSunkenReef(t);
 shapeCoastalReefGardens(t);
 cutCoralCanyon(t);
}
