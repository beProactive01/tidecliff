import {spanAt} from './Crossings.js';
const waterPieces=new Set(['B27','B28','B29','B30','B31','B32','B39']);
const critical=new Set(['zhou_letter','copper_key','gearbox','crowbar','signal_plate']);
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const anchors=[[-1019,822,-1031,821],[-71,-198,-79,-203],[1240,775,1248,779]];
export function anchorAt(p){return anchors.find(([x,z])=>Math.hypot(p.x-x,p.z-z)<4);}
export const campAnchors=anchors;
function axes(yaw){return [[Math.cos(yaw),-Math.sin(yaw)],[Math.sin(yaw),Math.cos(yaw)]];}
function intersects(a,sa,b,sb){
 const aa=axes(a.yaw),bb=axes(b.yaw),dot=(u,v)=>u[0]*v[0]+u[1]*v[1];
 for(const dir of [...aa,...bb]){
  const reach=(ax,size)=>(Math.abs(dot(dir,ax[0]))*size[0]+Math.abs(dot(dir,ax[1]))*size[2])*.5;
  if(Math.abs((b.x-a.x)*dir[0]+(b.z-a.z)*dir[1])>=reach(aa,sa)+reach(bb,sb)-.035)return false;
 }
 return true;
}
function terrainBase(id,pose,ground){
 const span=id==='B25'&&spanAt(pose);
 if(span)return ground(span.x+Math.sin(span.yaw)*4,span.z+Math.cos(span.yaw)*4)-.16;
 const base=ground(pose.x,pose.z);
 return waterPieces.has(id)?Math.max(base,-.15):base;
}
function supportTop(piece,definition){
 const lip=definition.deck ? .065 : ['B11','B15','B16'].includes(piece.id)?.08:0;
 return piece.y+definition.size[1]+lip;
}
// Local deck width follows the actual ten planks of the triangular floor.
function supportFootprint(pose,parent,definition,clamp=false){
 const c=Math.cos(parent.yaw),s=Math.sin(parent.yaw),dx=pose.x-parent.x,dz=pose.z-parent.z;
 const lx=c*dx-s*dz,lz=s*dx+c*dz,halfZ=definition.size[2]/2;
 const z=Math.max(-halfZ+.015,Math.min(halfZ-.015,lz));
 const board=Math.min(10,Math.floor((z/definition.size[2]+.5)*10)+1);
 const halfX=definition.size[0]*(parent.id==='B13'?board/10:1)*.5;
 const x=Math.max(-halfX+.015,Math.min(halfX-.015,lx));
 if(clamp){pose.x=parent.x+c*x+s*z;pose.z=parent.z-s*x+c*z;}
 return Math.abs(lx-x)<.016&&Math.abs(lz-z)<.016;
}
export function restoreCampSupports(objects,definitions,world){
 // Resolve parents first even if a player moved a newer platform beneath an older item.
 const byId=new Map(objects.map(b=>[b.uid,b])),visited=new Set();
 function align(b){
  if(visited.has(b))return;visited.add(b);
  const parent=byId.get(b.support);
  if(!parent){
   if(world){
    delete b.support;
    b.y=terrainBase(b.id,b,world.ground);
    restoreHutBed(b,world.hutFloor,definitions.get('B01').size);
   }
   return;
  }
  align(parent);
  const def=definitions.get(parent.id);
  if(!def?.deck&&!def?.wall)return;
  if(!supportFootprint(b,parent,def))supportFootprint(b,parent,def,true);
  b.y=supportTop(parent,def);
 }
 for(const b of objects)align(b);
}
function hutBedHeight(pose,size,floor){
 // The rush mat's lowest fibres already clear the support by 5 mm.
 const onPost=floor.postEnds?.some(post=>intersects(pose,size,post,[.14,0,.16]));
 return floor.top+(onPost ? .020 : 0);
}
export function restoreHutBed(b,floor,size){
 if(b.id==='B01'&&b.support==null&&Math.abs(b.x-floor.center.x)<floor.half.x&&Math.abs(b.z-floor.center.z)<floor.half.z){
  b.y=Math.max(b.y,hutBedHeight(b,size,floor));
 }
}
export function placement(def,pose,world,definitions){
 const {ground,objects,points,player,moving}=world;
 const span=def.id==='B25'?spanAt(pose):null;
 if(span)pose={...pose,x:span.x,z:span.z,yaw:span.yaw};
 const {x,z,yaw}=pose,base=ground(x,z),water=waterPieces.has(def.id),[w,,d]=def.size;
 const support=objects.filter(b=>b.uid!==moving&&supportFootprint(pose,b,definitions.get(b.id))&&
  ((definitions.get(b.id).deck&&def.rest.includes('deck'))||(definitions.get(b.id).wall&&def.rest.includes('wall'))))
  .sort((a,b)=>supportTop(b,definitions.get(b.id))-supportTop(a,definitions.get(a.id)))[0];
 const floor=def.id==='B01'&&world.hutFloor;
 const onFloor=floor&&intersects(pose,def.size,{...floor.center,yaw:0},[2*floor.half.x,0,2*floor.half.z]);
 const y=support?supportTop(support,definitions.get(support.id)):onFloor?hutBedHeight(pose,def.size,floor):terrainBase(def.id,pose,ground);
 let err='';
 const aa=axes(yaw);
 const heights=[-1,1].flatMap(i=>[-1,1].map(j=>ground(x+i*w*.48*aa[0][0]+j*d*.48*aa[1][0],z+i*w*.48*aa[0][1]+j*d*.48*aa[1][1])));
 if(base<(water?-10:.26)&&!support)err='地基在水下。';
 if(!support&&!water&&def.id!=='B25'&&Math.max(...heights)-Math.min(...heights)>Math.max(1.1,w*.38,d*.38))err='这里太陡。找块平地，或放到搭好的平台上。';
 if(def.rest.includes('wall')&&!support)err='先搭好墙或柱子，再放屋顶。';
 if(['B28','B29','B27'].includes(def.id)&&Math.min(...heights)>1.8)err='这个要建在水边。';
 if(['B30','B31','B32','B39'].includes(def.id)&&base>-.65)err='水深不足。';
 if(['B31','B32'].includes(def.id)&&!([...points.filter(p=>p.kind==='dock'||p.id==='slip'),...objects.filter(b=>['B24','B28'].includes(b.id))].some(b=>near(b,pose)<23)))err='需要靠近船架或码头。';
 if(def.id==='B25'&&!span)err='把桥放在断木和石墩之间。';
 if(def.id==='B26'&&!anchorAt(pose))err='把绳锚放到水沟、石井或山洞里有凹槽的石头边。';
 if(def.id==='B35'&&near(pose,{x:-101,z:-248})>5)err='在主灯塔的光学台旁安装。';
 if(onFloor&&!support){
  const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
  const overEdge=Math.abs(x-floor.center.x)+(c*w+s*d)/2>floor.half.x||
   Math.abs(z-floor.center.z)+(s*w+c*d)/2>floor.half.z;
  const inWall=world.hutWalls.some(wall=>intersects(pose,def.size,{...wall.center,yaw:wall.rotY},[2*wall.half.x,0,2*wall.half.z]));
  if(overEdge||inWall)err='把睡垫往屋里挪一点，别贴着墙。';
 }
 if(intersects(pose,def.size,player,[.7,1.8,.7])&&Math.abs(y-player.y)<2)err='退开一点。你站在要放东西的位置上。';
 if(points.some(p=>p.chapter>=0&&Math.abs(p.y-y)<2&&intersects(pose,def.size,{...p,yaw:0},[1.6,2,1.6])))err='别把设备旁的路堵住。';
 for(const b of objects){
  if(b.uid===moving||b===support)continue;
  const size=definitions.get(b.id).size;
  if(y>=b.y+size[1]-.025||b.y>=y+def.size[1]-.025)continue;
  if(intersects(pose,def.size,b,size)){err='这里已经放了别的东西。';break;}
 }
 return {x,z,y,yaw,support:support?.uid,err};
}
export function storeItem(state,b,k){
 if(critical.has(k))return '任务要用的东西得带在身上。';
 const max=b.id==='B36'?12:48;
 if(Object.values(b.stock).reduce((a,n)=>a+n,0)>=max)return '容器已满。';
 if(!(state.bag[k]>0))return '物品已经用完。';
 state.bag[k]--;b.stock[k]=(b.stock[k]||0)+1;return '已收好。';
}
export function drawWater(s,b){
 if(b.id==='B22'){
  if(!(s.bag.raw_water>0))return '先去泉眼打一份水。';
  if(!(b.uses>0)){if(!s.bag.filter_core)return '装个新滤芯，可以滤六份水。';s.bag.filter_core--;b.uses=6;}
  s.bag.raw_water--;b.uses--;
 }else{
  if((b.rain||0)<1)return '池子还没满一份水，得再等场雨。';
  b.rain--;
 }
 s.transfer({boiled_water:1});return '接到一份饮用水。';
}
export function climate(s,dt,{swimming,rain,hour,roof,fire,shade}){
 const night=hour<6||hour>=19;
 const rate=swimming?9:rain&&!roof ? .9 : fire?-2.6:roof?-.65:-.23;
 s.wet=Math.max(0,Math.min(100,(s.wet||0)+dt*rate));
 const target=fire?25:night?21-s.wet*.075:shade||roof?26:rain?24:32;
 s.warmth=target+((s.warmth??26)-target)*Math.exp(-dt/65);
 if(s.warmth<18)s.stamina=Math.max(0,s.stamina-dt*.45);
 if(s.warmth>30)s.water=Math.max(0,s.water-dt*.012*(s.options?.calm ? .35 : 1));
 if(rain)for(const b of s.pieces)if(b.id==='B23')b.rain=Math.min(12,(b.rain||0)+dt/24);
}
