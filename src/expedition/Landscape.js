import {reefHabitats} from './ReefHabitats.js';
import {Group,InstancedMesh,Matrix4,Vector3,Quaternion} from '../engine/index.js';
import {mulberry32} from '../util/Noise.js';
import {strandFan} from '../world/vegetation/StrandFan.js';
import {plantLandingThickets} from './CoastalForest.js';
import {model} from './Models.js';
import {islands,coast} from './Archipelago.js';
import {landings} from './Trails.js';

const cliffHeadlands={
 salt:[[2.93,1.05,.48],[4.07,.94,.38]],
 west:[[-.90,1.9,1.52],[-.51,1.6,1.15],[.62,1.64,1.24]],
 east:[[-2.50,2.05,1.32],[-2.21,1.70,1.06],[-1.87,1.78,1.25]],
 reef:[[-1.87,1.56,.98],[-1.09,1.48,.68],[.36,1.15,.54]],
 cape:[[1.45,1.65,1.16],[.51,1.40,.92]],
 pine:[[2.76,1.53,.99],[3.53,1.20,.76]],
 mangrove:[[1.55,.98,.37]]
};

function headlands(art){
 const docks=landings();
 for(const island of islands){
  for(const [angle,width,height] of cliffHeadlands[island.id]||[]){
   const dx=Math.cos(angle),dz=Math.sin(angle);
   let r=island.r;
   for(let i=0;i<3;i++)r+=coast(island,island.x+dx*r,island.z+dz*r);
   const x=island.x+dx*(r-5),z=island.z+dz*(r-5);
   if(docks.some(p=>Math.hypot(p.x-x,p.z-z)<65))continue;
   // The scan lies against the foreland. Preserve the shallow route on its seaward side.
   const yaw=Math.PI/2-angle,y=art.ground(x,z)-3.1;
   const patches=[
    [x,y,z,yaw,[width,height,1.65]],
    [x-dz*width*15-dx*3,y-.85,z+dx*width*15-dz*3,yaw+.15,[width*.52,height*.63,1.35]]
   ];
   art.stream.push({args:['coastal_cliff_02',x,z],placements:patches,range:2200,load:()=>modelBatch(art,'coastal_cliff_02',patches,true)});
   art.box(x,y+height*2,z,24*width,height*5.7,4.4,yaw);
  }
 }
}

const buriedCliffs=new WeakMap();
function buriedCliff(geometry){
 if(buriedCliffs.has(geometry))return buriedCliffs.get(geometry);
 const shaped=geometry.clone(),vertices=shaped.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  // Lower the scan's square ends under the beach, with a broken upper edge.
  const r=Math.min(1,Math.max(0,(Math.abs(x)-10.4+Math.sin(z*.7+x*.21)*1.55)/8.6));
  const edge=r*r*(3-2*r);
  vertices.setY(i,vertices.getY(i)*(1-edge*.92)-edge*2.6);
 }
 shaped.computeVertexNormals();shaped.computeBoundingBox();shaped.computeBoundingSphere();
 buriedCliffs.set(geometry,shaped);return shaped;
}

async function modelBatch(art,id,positions,far=false){
 const original=id==='strand-fan'?strandFan():await model(id),root=new Group(),axis=new Vector3(0,1,0);
 original.updateMatrixWorld(true);
 if(id==='reef-rock-large')for(const [x,y,z,yaw,scale] of positions)art.addRockCollider(id,original,x,y,z,yaw,scale);
 const center=far?positions[0]:[0,0,0],lodParts=[];
 root.position.set(center[0],0,center[2]);
 if(far)original.updateDetail?.(Infinity);
 const instances=positions.map(([x,y,z,yaw,scale])=>new Matrix4().compose(
  new Vector3(x-root.position.x,y,z-root.position.z),new Quaternion().setFromAxisAngle(axis,yaw),new Vector3(...(Array.isArray(scale)?scale:[scale,scale,scale]))));
 original.traverse(part=>{
  if(!part.isMesh)return;
  const geometry=far?buriedCliff(part.geometry):part.geometry;
  const mesh=new InstancedMesh(geometry,part.material,positions.length);
  for(let i=0;i<instances.length;i++)mesh.setMatrixAt(i,new Matrix4().multiplyMatrices(instances[i],part.matrixWorld));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=!far;mesh.receiveShadow=true;root.add(mesh);
  if(far)lodParts.push([mesh,part]);
 });
 if(far&&original.updateDetail){
  const largest=Math.max(...positions.flatMap(p=>p[4]));
  root.updateDetail=distance=>{
   original.updateDetail(distance/largest);
   for(const [mesh,part] of lodParts){
    const geometry=buriedCliff(part.geometry);
    if(mesh.geometry===geometry)continue;
    mesh.geometry=geometry;mesh.computeBoundingSphere();
   }
  };
  art.detailed.push(root);
 }
 root.hidePlant=i=>{
  const hidden=new Matrix4().makeScale(0,0,0);
  for(const part of root.children){part.setMatrixAt(i,hidden);part.instanceMatrix.needsUpdate=true;}
 };
 art.app.scene.add(root);return root;
}
// Native island vegetation supplies the canopy at distance. Scanned broadleaf trees,
// understory and rock faces occupy the routes a player can inspect at arm's length.
export function detailLandscape(art){
 headlands(art);
 function scatter(id,x,z,yaw,scale,range,y=art.ground(x,z)){
  art.asset(id,x,z,yaw,scale,y);
  art.stream.at(-1).range=range;
 }
 // Use textured coral surfaces in the shallow dive routes. Each bank uses
 // nearby instances of the same mesh and keeps the gaps between banks swimmable.
 const rng=mulberry32(829431);
 const banks=[[-5,547],[6,552],[15,552],[-9,560],[38,547],[35,554.8],[40,557.3],[-4.8,551.3],[-48,532],[30,54],
  [2,585],[-5,601],[5,615],[-3,635],[7,657],[-2,674],[488,76],[-552,-129],[-34,2005],[-47,2020],[1315,-506]];
 const community=['staghorn-coral','purple-sea-fan','reef-rock-large','yellow-vase-sponge',
    'sea-anemone','brain-coral','staghorn-coral','yellow-vase-sponge','table-coral'];
 for(const bank of reefHabitats(art.app.terrainData)){
  if(bank.zone==='slope'&&bank.sector%3===0)banks.push([bank.x,bank.z]);
  if(bank.zone==='wall'&&bank.sector%4===0)banks.push([bank.x+Math.cos(bank.angle)*15,bank.z+Math.sin(bank.angle)*15]);
 }
 for(const [cx,cz] of banks){
  const groups=new Map(),occupied=[];
  for(let j=0;j<60;j++){
   const angle=rng()*Math.PI*2, r=Math.sqrt(rng());
   const x=cx+Math.cos(angle)*r*8,z=cz+Math.sin(angle)*r*4.5;
   const floor=art.ground(x,z),y=art.app.reef.floorHeightAt(x,z);
   if(y> -1.65||floor< -34||y-floor>2.4)continue;
   if(z>542&&z<561&&Math.abs(x-(.9+.09*(z-552)))<1.65)continue;
   const id=community[j%community.length];
   const size=(id==='yellow-vase-sponge'?2.1:id==='reef-rock-large'?1.05:1.2)*(.75+rng()*.52);
   if(occupied.some(p=>Math.hypot(x-p.x,z-p.z)<.48*(size+p.size)))continue;
   occupied.push({x,z,size});if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push([x,y-.05*size,z,angle,size]);
  }
  for(const [id,items] of groups)art.stream.push({args:[id,cx,cz],placements:items,surface:'reef',range:43,load:()=>modelBatch(art,id,items)});
 }
 plantLandingThickets(art,islands,modelBatch);
 const groves=[
  [0,501],[18,480],[-84,-155],[-104,-198],[589,-19],[-645,-162],
  [1274,-544],[1378,-702],[180,1855],[-27,1980],[-1013,-611],
  [-310,909],[-627,939],[-813,831],[-1013,836],[1091,1451],[1162,1207],[1149,958],[1230,800]
 ];
 for(const [cx,cz] of groves){
  const t=art.app.terrainData,batches={sward:[],meadow:[]};
  for(let i=0;i<20;i++){
   const angle=i*2.4+cx*.02,r=4.8+(i%5)*2.1,x=cx+Math.cos(angle)*r,z=cz+Math.sin(angle)*r;
   const index=Math.floor(z-t.origin)*t.res+Math.floor(x-t.origin);
   if(t.sand[index]>80||t.path[index]>80||art.ground(x,z)<1.7)continue;
   if(i===0||i===9||i===14){
    const scale=1.3+(i%3)*.32;
    scatter(i===9?'island_tree_03':'island_tree_02',x,z,angle,scale,57);
   }else batches[i%3?'sward':'meadow'].push([x,art.ground(x,z),z,angle,.65+(i%5)*.14]);
  }
  for(const [id,positions] of Object.entries(batches))if(positions.length)
   art.stream.push({args:[id,cx,cz],placements:positions,range:36,load:()=>modelBatch(art,id,positions)});
 }
 for(const a of islands.filter(q=>q.height>=70)){
  for(let j=0;j<4;j++){
   const angle=a.angle+j*1.57,dx=Math.cos(angle),dz=Math.sin(angle);
   let r=a.r;for(let n=0;n<5;n++)r+=coast(a,a.x+dx*r,a.z+dz*r);
   const x=a.x+dx*(r-a.beach-8),z=a.z+dz*(r-a.beach-8),yaw=Math.PI/2-angle;
   const scale=.44+(j%3)*.09,y=art.ground(x,z)-1.9;
   scatter('coastal_cliff_02',x,z,yaw,scale,145,y);
   art.box(x,y+2*scale,z,19*scale,4*scale,2.2*scale,yaw);
  }
 }
 for(const [x,z,angle,scale] of [[-52,2000,.45,.26],[45,445,-.68,.17],[528,66,.85,.22],[1047,1756,2.2,.28]]){
  scatter('coast_rocks_02',x,z,angle,scale,98,art.ground(x,z)-.32);
 }
}
