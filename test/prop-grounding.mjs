// Offline audit of authored point placements. Uses the shipping terrain, prop meshes and
// their actual vertices, including each separate rock, shell, reed and branch in a pickup.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {TerrainData} from '../src/world/TerrainData.js';
import {Village} from '../src/world/Village.js';
import {Colliders} from '../src/world/Colliders.js';
import {Group,Matrix4,Quaternion,Scene,Vector3} from '../src/engine/index.js';
import {Scenery} from '../src/expedition/Scenery.js';
import {Reef} from '../src/world/Reef.js';
import {WORLD} from '../src/world/WorldLayout.js';
import {Noise2D,mulberry32} from '../src/util/Noise.js';
import {gardenGeometry} from '../src/world/reef/AbyssalLife.js';
import {strandFan} from '../src/world/vegetation/StrandFan.js';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
import {Harvest} from '../src/expedition/Harvest.js';
import {Vendor} from '../src/game/Vendor.js';
import {vaults} from '../src/expedition/Vaults.js';

const info=JSON.parse(await readFile(new URL('../public/models/props/props.json',import.meta.url)));
const bytes=await readFile(new URL('../public/models/props/props.bin',import.meta.url));
const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
const terrain=new TerrainData(),scene=new Scene(),colliders=new Colliders();
class AuditVillage extends Village {_assemble(){} _buildSign(){} _buildLanterns(){}}
const village=new AuditVillage({terrain,scene,colliders});
const unsupported=village.foundationChecks.filter(p=>p.y>terrain.heightAt(p.x,p.z)+.015);
assert.equal(unsupported.length,0,JSON.stringify(unsupported));
console.log('Village posts and foundations:',village.foundationChecks.length);
const kit={info,verts:new Float32Array(buffer,0,info.vertexCount*info.vertexFloats),index:new Uint32Array(buffer,info.indexByteOffset,info.indexCount),material:{}};
const eager=[];
class AuditScenery extends Scenery{
 async add(...args){eager.push(args);return new Group();}
 streamNear(){}
}
// Build the real coral height field on the CPU; animation and GPU upload do not change the floor.
const reef=Object.assign(Object.create(Reef.prototype),{terrain,center:WORLD.reef.center,radius:WORLD.reef.radius,
 rng:mulberry32(20260923),noise:new Noise2D(4242),noise2:new Noise2D(977),timings:{},items:{hard:[],soft:[]}});
reef.buildKinds();reef.initFields();reef.placeLayers();
const art=new AuditScenery({terrainData:terrain,scene,colliders,query:{allocate:()=>0},reef,localLights:{add:v=>v}});
Vendor.prototype.loadCharacter=async()=>{};
await art.init(kit);

const failures=[];
let checked=0,parts=0,indoor=0;
for(const p of art.points){
 if(!p.mesh)continue;
 const vault=vaults.find(v=>v.cells.some(c=>Math.abs(c.x-p.x)<2&&Math.abs(c.z-p.z)<2));
 const height=(x,z)=>vault?terrain.vaultFloors[vault.id]+.01:terrain.heightAt(x,z);
 if(vault)indoor++;
 for(const picked of p.prop==='fruit'?[false,true]:[false]){
  if(picked)art.updateFruit({clock:0,cool:{[p.id]:1}});
  const m=p.mesh;
  m.updateMatrixWorld();
  const mat=m.matrixWorld.elements,bounds=m.geometry.attributes.position;
  const starts=m.geometry.userData.findStarts??[0];
  for(let j=0;j<starts.length;j++){
   let gap=Infinity;
   for(let i=starts[j];i<(starts[j+1]??bounds.count);i++){
    const x=bounds.getX(i),y=bounds.getY(i),z=bounds.getZ(i);
    const worldY=mat[1]*x+mat[5]*y+mat[9]*z+mat[13];
    gap=Math.min(gap,worldY-height(p.x+x,p.z+z));
   }
   parts++;
   if(gap>.015)failures.push({id:p.id,part:j,centimetres:Math.round(gap*100)});
  }
 }
 checked++;
}
console.log({pointMeshes:checked,individualChecks:parts,vaultSites:indoor,failures});
assert.equal(failures.length,0,'unseated point meshes');

function assertPile(meshes,x,z,width){
 let foot=Infinity;const point=new Vector3();
 for(const mesh of meshes){
  mesh.updateMatrixWorld();const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getX(i)-x)>width*.51||Math.abs(p.getZ(i)-z)>width*.51)continue;
   point.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(mesh.matrixWorld);
   foot=Math.min(foot,point.y-terrain.heightAt(point.x,point.z));
  }
 }
 assert(foot<.015,'unsupported pile at '+[meshes[0]?.position.x,meshes[0]?.position.z,x,z]);
}
let dockFootings=0,caveFootings=0;
for(const dock of art.points.filter(p=>p.kind==='dock')){
 const meshes=scene.children.filter(m=>m.isMesh&&m.position.x===dock.x&&m.position.z===dock.z&&m.position.y===1.05);
 for(const z of [0,3,6,9])for(const x of [-.88,.88]){assertPile(meshes,x,z,.17);dockFootings++;}
 for(let i=1;i<=5;i++)for(const x of [-.6,.6]){assertPile(meshes,x,-1-i*.39,.13);dockFootings++;}
}
for(const [cx,cz,posts] of [[-1032,821,[...Array.from({length:25},(_,i)=>[3.35*Math.cos(i*.22),3.35*Math.sin(i*.22),.17]),[.4,-1.36,.2],[2.7,-1.36,.2]]],
 [1304,-522,Array.from({length:12},(_,i)=>[-2.45,(i-5)*.41,.16])]]){
 const meshes=scene.children.filter(m=>m.isMesh&&m.position.x===cx&&m.position.z===cz);
 for(const [x,z,w] of posts){assertPile(meshes,x,z,w);caveFootings++;}
}
let firstPierLegs=0,floorModules=0;
for(const z of [535,541,547]){
 const meshes=scene.children.filter(m=>m.isMesh&&m.position.x===-10&&m.position.z===z&&m.position.y===1.2);
 for(const dx of [-1,1])for(const dz of [-1.28,.72,2.72]){
  if(terrain.heightAt(-10+dx,z+dz)<1.2-2.15*.8-.015)assertPile(meshes,dx,dz,.19);
  firstPierLegs++;
 }
}
for(const v of vaults)for(const cell of v.cells){
 const floor=terrain.vaultFloors[v.id];
 assert(Math.abs(colliders.groundHeightAt(cell.x,cell.z,floor+.15)-(floor+.01))<.015);
 floorModules++;
}
assert.equal(dockFootings,126);assert.equal(caveFootings,39);assert.equal(firstPierLegs,18);assert.equal(floorModules,42);
console.log({dockFootings,caveFootings,firstPierLegs,floorModules});

const startOres=scene.children.length;
const harvest=new Harvest({app:art.app,art,state:{pieces:[]},fauna:{actor:[]}});
const oreMeshes=scene.children.slice(startOres);
assert.equal(oreMeshes.length,harvest.ores.length);
for(const [i,m] of oreMeshes.entries()){
 for(const depleted of [false,true]){
  if(depleted)harvest.ores[i].deplete();
  m.updateMatrixWorld();const p=m.geometry.attributes.position,pt=new Vector3();let clearance=Infinity;
  for(let j=0;j<p.count;j++){
   pt.set(p.getX(j),p.getY(j),p.getZ(j)).applyMatrix4(m.matrixWorld);
   clearance=Math.min(clearance,pt.y-terrain.heightAt(pt.x,pt.z));
  }
  assert(clearance<.015,harvest.ores[i].id+' floating');
 }
}
console.log('Ore seams, both intact and mined:',oreMeshes.length);

// Use the mesh hierarchy and scaling from the GLB, including nested authoring transforms.
const cache=new Map(),point=new Vector3();
async function vertices(id){
 if(cache.has(id))return cache.get(id);
 const forms={'staghorn-coral':['branch',.50],'purple-sea-fan':['fan',.68],'yellow-vase-sponge':['vase',.38]};
 if(id==='strand-fan'||forms[id]){
  const geo=id==='strand-fan'?strandFan().geometry:gardenGeometry(forms[id][0]);
  const scale=forms[id]?.[1]??1,positions=Float32Array.from(geo.attributes.position.array,n=>n*scale);
  cache.set(id,positions);return positions;
 }
 const file=await readFile(new URL('../public/models/tidecliff/'+id+'.glb',import.meta.url));
 const glb=parseGLB(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)),mesh=[];
 function collect(i,parent){
  const n=glb.nodes[i],m=parent.clone().multiply(new Matrix4().compose(new Vector3(...n.t),new Quaternion(...n.r),new Vector3(...n.s)));
  for(const part of glb.meshes[n.mesh]??[]){
   const a=part.attributes.POSITION.array;
   for(let v=0;v<a.length;v+=3){point.fromArray(a,v).applyMatrix4(m);mesh.push(point.x,point.y,point.z);}
  }
  for(const c of n.children)collect(c,m);
 }
 for(const i of glb.roots)collect(i,new Matrix4());
 const positions=Float32Array.from(mesh);cache.set(id,positions);return positions;
}
const skipped={streamBatches:0,builtSupports:0,floating:0};
let modelCount=0;
let batchCount=0,reefCount=0;
const slots=[...eager.map(args=>({args})),...art.stream].flatMap(slot=>{
 if(!slot.placements)return [slot];
 batchCount++;
 return slot.placements.map(([x,y,z,yaw,scale])=>({args:[slot.args[0],x,z,yaw,scale,y],surface:slot.surface}));
});
for(const {args,load,surface} of slots){
 const [id,x,z,yaw=0,scale=1,base]=args;
 if(load){skipped.streamBatches++;continue;}
 if(id==='lagoon_outrigger'){skipped.floating++;continue;}
 const height=surface==='reef'?(x,z)=>reef.floorHeightAt(x,z):(x,z)=>terrain.heightAt(x,z);
 if(surface==='reef')reefCount++;
 const floor=height(x,z),y=base??floor;
 if(id.startsWith('cold-war-bunker')||id==='storehouse_bulkhead'||id==='fishing_pier'||(id==='boulder'&&y>floor+1.5)){skipped.builtSupports++;continue;}
 const positions=await vertices(id),c=Math.cos(yaw),s=Math.sin(yaw),[sx,sy,sz]=Array.isArray(scale)?scale:[scale,scale,scale];
 let gap=Infinity;
 for(let v=0;v<positions.length;v+=3){
  const dx=positions[v]*sx,dz=positions[v+2]*sz;
  gap=Math.min(gap,y+positions[v+1]*sy-height(x+c*dx+s*dz,z-s*dx+c*dz));
  if(gap<=.015)break;
 }
 if(gap>.015)failures.push({id,x,z,centimetres:Math.round(gap*100)});
 modelCount++;
}
// Every stone foot in the rotated mill must be embedded in a cleared, level pad.
const mill=await vertices('rainmill'),millGround=terrain.heightAt(1364,-667),legs=new Set();
for(let i=0;i<mill.length;i+=3){
 if(mill[i+1]>-.299)continue;
 const x=1364+.75*(Math.cos(.55)*mill[i]+Math.sin(.55)*mill[i+2]),z=-667+.75*(-Math.sin(.55)*mill[i]+Math.cos(.55)*mill[i+2]);
 assert(Math.abs(terrain.heightAt(x,z)-millGround)<.015,'mill pier hangs over hillside');
 assert(terrain.path[Math.floor(z-terrain.origin)*terrain.res+Math.floor(x-terrain.origin)]>200,'vegetation inside mill');
 legs.add(Math.sign(mill[i]-3)+','+Math.sign(mill[i+2]));
}
assert.equal(legs.size,4,'all four stone piers');
console.log({modelCount,modelTypes:cache.size,millPiers:legs.size,batchCount,reefCount,skipped,failures:failures.slice(0,24)});
assert.equal(failures.length,0,'unseated GLB models');

// Instantiate every current build recipe. For load-bearing pieces also inspect their posts
// on a rotated, sloping footprint. The boat and buoy are intentionally water-supported.
const {pieces}=await import('../src/expedition/Voyage.js');
const slope=(x,z)=>2+x*.21-z*.13;
art.ground=slope;
for(const def of pieces){
 const b={uid:1000+pieces.indexOf(def),id:def.id,x:0,y:2,z:0,yaw:.57};
 const root=art.build(b);
 assert(root.ownedGeometry||['B02','B04','B31'].includes(b.id),def.id);
 if(['B03','B12','B13','B18','B25','B27','B28','B29'].includes(b.id)){
  const pos=root.ownedGeometry.attributes.position;
  const {sin,cos}=Math,c=cos(b.yaw),s=sin(b.yaw);
  let contacts=0;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i);
   if(b.y+pos.getY(i)<=slope(c*x+s*z,-s*x+c*z)+.015)contacts++;
  }
  assert(contacts>=4,def.id+' floating footings');
 }
}
console.log('Camp definitions instantiated:',pieces.length);
