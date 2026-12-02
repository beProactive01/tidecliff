import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
import {fieldList} from '../src/expedition/FieldList.js';
import {vaults} from '../src/expedition/Vaults.js';
const root=new URL('../public/models/tidecliff/',import.meta.url),sources=JSON.parse(await readFile(new URL('SOURCES.json',root)));
const surfaceFiles=new Map();
for(const family of ['worksite','dock']){
 for(const [name,sha] of Object.entries(sources[family+'_finishes'].maps))surfaceFiles.set(family+'/'+name,sha);
}
const sharedSurfaces=new Set();
for(const f of (await readdir(root)).filter(f=>f.endsWith('.glb'))){
 const buf=await readFile(new URL(f,root));
 assert.equal(createHash('sha256').update(buf).digest('hex'),sources.files[f],f);
 const m=parseGLB(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));assert(m.roots.length);for(const im of m.images)assert(['image/png','image/jpeg','image/webp'].includes(im.mimeType),f);
 for(const image of m.images){
  if(!image.uri)continue;
  if(sharedSurfaces.has(image.uri))continue;
  sharedSurfaces.add(image.uri);
  const pixels=await readFile(new URL(image.uri,root));
  assert.equal(createHash('sha256').update(pixels).digest('hex'),surfaceFiles.get(image.uri),image.uri);
 }
 for(const group of m.meshes)for(const p of group){
  assert.equal(p.mode,4,f);assert(p.attributes.NORMAL&&p.attributes.POSITION,f);
  const color=m.materials[p.material]?.pbrMetallicRoughness?.baseColorTexture;
  if(!color||!surfaceFiles.has(m.images[m.textures[color.index].source].uri))continue;
  const uv=p.attributes.TEXCOORD_0.array;
  for(let i=0;i<p.indices.length;i+=3){
   const a=p.indices[i]*2,b=p.indices[i+1]*2,c=p.indices[i+2]*2;
   const area=(uv[b]-uv[a])*(uv[c+1]-uv[a+1])-(uv[b+1]-uv[a+1])*(uv[c]-uv[a]);
   assert(Math.abs(area)>1e-8,`Collapsed material UV on ${f}, triangle ${i/3}`);
  }
 }
}
assert.equal(sharedSurfaces.size,surfaceFiles.size);
assert.equal(fieldList.length,83);assert.equal(new Set(fieldList.map(s=>s[1])).size,83);
for(const v of vaults)assert(v.cells.length>=6&&v.cells.some(c=>c.open.length>2));
console.log('World meshes, texture formats, asset hashes, field roster and underground floor plans passed.');

for(const [name,entry] of Object.entries(sources.levels)){
 const data=await readFile(new URL(name,root));assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);
 const src=await readFile(new URL(entry.source,root)),m=parseGLB(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength));let offset=0;
 for(const part of m.meshes.flat())for(let level=0;level<2;level++){const n=data.readUInt32LE(offset);offset+=4;assert(n>0&&n%3===0&&n<=part.indices.length);
 for(let i=0;i<n;i++,offset+=4)assert(data.readUInt32LE(offset)<part.attributes.POSITION.array.length/3);}
 assert.equal(offset,data.length);
}

// The close-range field models must have complete geometry and articulated parts.
const {coastalAnimal}=await import('../src/expedition/CoastalAnimals.js');
for(const id of [26,46,29,32,33,34,35,53,54,55,56,57,58]){
 const root=coastalAnimal(id);
 assert(root.getObjectByName(id===26||id===46?'walkingL3':id===29?'arm7':id<=35?'legFrontRight':'wingRight'));
 root.traverse(node=>{
  if(!node.isMesh)return;
  const {position,uv,normal,color}=node.geometry.attributes;
  assert.equal(position.count,uv.count);
  assert.equal(position.count,normal.count);
  assert.equal(position.count,color.count);
  assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
 });
}

const forms=await import('../src/world/reef/LagoonGeometry.js');
const {mulberry32}=await import('../src/util/Noise.js');
for(const [name,build] of Object.entries(forms)){
 let previous=Infinity;
 for(let lod=0;lod<3;lod++){
  const g=build(mulberry32(19),lod);
  assert(g.index.count<previous && g.index.count>0,name);
  previous=g.index.count;
  assert(g.attributes.normal.array.every(Number.isFinite),name);
  assert(g.attributes.position.array.every(Number.isFinite),name);
  assert(g.index.array.every(i=>i<g.attributes.position.count),name);
 }
}

// Sample the same plant at every distance. Separate stipe and blade vertices
// keep the holdfast still, while the crown and blade tips survive simplification.
// The upstream models feed two batch layouts. Every LOD needs finite positions
// and matching four-channel material / animation data.
const {gardenGeometry}=await import('../src/world/reef/AbyssalLife.js');
for(const kind of ['fish','manta','branch','fan','barrel','vase','bowl','tubes','ribbon','carpet','frond']){
 for(let level=0;level<(kind==='manta'?4:3);level++){
  const mesh=gardenGeometry(kind,level,7),{position,normal,aData}=mesh.attributes;
  assert(position.count>0 && position.count===normal.count && position.count===aData.count,kind);
  assert.equal(aData.itemSize,4);
  for(const attr of [position,normal,aData])assert(attr.array.every(Number.isFinite),kind);
  assert(mesh.index.array.every(i=>i<position.count),kind);
  if(kind==='manta')assert(aData.array.some((v,i)=>i%4===2&&v>.9),'manta wing weights');
 }
}
const {createKelpColumn}=await import('../src/world/reef/ReefGeometry.js');
for(const seed of [19,36]){
 let triangles=Infinity, crown;
 for(let lod=0;lod<3;lod++){
  const g=createKelpColumn(mulberry32(seed),lod),{position,normal,aData}=g.attributes;
  assert(g.index.count/3<triangles);triangles=g.index.count/3;
  assert(g.index.array.every(i=>i<position.count));
  assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  const data=aData.array;
  assert(data.some((v,i)=>i%4===2&&v===2&&data[i+1]===0));
  assert(data.some((v,i)=>i%4===2&&v===0&&data[i+1]===1));
  crown??=g.boundingBox.max.y;
  assert(Math.abs(crown-g.boundingBox.max.y)<.08);
 }
}

const {forestAnimal}=await import('../src/expedition/ForestAnimals.js');
const {forestInsect}=await import('../src/expedition/ForestInsects.js');
for(const id of [36,37,39,41,42,47,48,49,50,51,52]){
 const obj=forestAnimal(id)||forestInsect(id);
 let vertices=0;
 obj.traverse(part=>{if(!part.isMesh)return;const a=part.geometry.attributes;
  assert.equal(a.uv.count,a.position.count);assert.equal(a.normal.count,a.position.count);
  assert(a.position.array.every(Number.isFinite)&&a.normal.array.every(Number.isFinite));vertices+=a.position.count;
 });
 assert(vertices>600,id);
}
for(const [file,clips] of [['feral-goat',['walk','idle']],['fruit-bat',['flight']]]){
 const buf=await readFile(new URL(file+'.glb',root)),m=parseGLB(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));
 assert(m.skins[0].joints.length>=5);assert.deepEqual(m.animations.map(a=>a.name).sort(),clips.sort());
 for(const part of m.meshes.flat()){
  const weights=part.attributes.WEIGHTS_0.array,ids=part.attributes.JOINTS_0.array;
  for(let i=0;i<weights.length;i+=4){assert(Math.abs(weights[i]+weights[i+1]+weights[i+2]+weights[i+3]-1)<1e-4);assert(ids[i+1]<m.skins[0].joints.length);}
 }
}

const {floweringPlant}=await import('../src/expedition/FloweringPlants.js');
const {openWaterAnimal}=await import('../src/expedition/OpenWaterAnimals.js');
for(const [build,ids] of [[floweringPlant,[67,68,69,70,72,73,74]],[openWaterAnimal,[23,31]]]){
 for(const id of ids){const plant=build(id);
  plant.traverse(p=>{if(!p.isMesh)return;const a=p.geometry.attributes;
   assert(a.position.count>600&&a.position.array.every(Number.isFinite),id);
   assert.equal(a.normal.count,a.uv.count);assert(a.normal.array.every(Number.isFinite),id);
  });
 }
}
const coat=await readFile(new URL('boar-coat.webp',root));assert.equal(coat.toString('ascii',8,12),'WEBP');
assert.equal(createHash('sha256').update(coat).digest('hex'),sources.files['boar-coat.webp']);

// Gathering sites share geometry. Thin shells must meet a sloping beach without tipping
// stems sideways; the build preview and placed sleeping mat must use the same footprint.
{
 const {Scenery}=await import('../src/expedition/Scenery.js');
 const {seatShoreFind}=await import('../src/expedition/ShoreFinds.js');
 const {Scene,Vector3}=await import('../src/engine/index.js');
 const {LAYER}=await import('../src/game/StallKit.js');
 const art=new Scenery({scene:new Scene()});art.kit={material:{}};
 const slope={heightAt:(x,z)=>5+.45*(x-10)-.3*(z-20),normalAt:(x,z,out)=>out.set(-.45,1,.3).normalize()};
 for(const prop of ['drift','shells','gravel','reeds','fruit']){
  const geo=art.prop('gather',prop),{position,normal,aLayer}=geo.attributes;
  assert.equal(art.prop('gather',prop),geo);
  assert(geo.index.count>0&&geo.index.count<18000,prop);
  assert(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite),prop);
  for(let i=0;i<normal.count;i++)assert(Math.abs(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i))-1)<1e-4,prop);
  assert.equal(geo.groups.length,0);assert(geo.index.array.every(i=>i<position.count));
  assert(aLayer.array.includes(prop==='drift'?LAYER.DRIFTWOOD:prop==='gravel'?LAYER.FLINT:LAYER.PLAIN));
  const mesh=art.mesh(geo,10,5,20);seatShoreFind(mesh,prop,slope);mesh.updateMatrixWorld();
  const foot=new Vector3(.4,0,-.3).applyMatrix4(mesh.matrixWorld),tip=new Vector3(.4,1,-.3).applyMatrix4(mesh.matrixWorld);
  assert(Math.abs(foot.y-(5+.45*.4+.3*.3))<1e-6);assert.deepEqual(tip.sub(foot).toArray(),[0,1,0]);
 }
 const {Voyage}=await import('../src/expedition/Voyage.js'),{resources}=await import('../src/expedition/Route.js');
 const ripe=art.prop('gather','fruit'),berries=resources.find(p=>p.id==='first-berries');
 const shrub={...berries,mesh:art.mesh(ripe,berries.x,0,berries.z)};
 const second={id:'other',mesh:art.mesh(ripe,0,0,0)};art.fruitSites.push(shrub,second);
 const state=new Voyage();state.gather(shrub);art.updateFruit(state);
 const picked=shrub.mesh.geometry;
 assert.notEqual(picked,ripe);assert.equal(second.mesh.geometry,ripe);
 const shrubParts=g=>{
  const {position,aUV2}=g.attributes,stemsAndLeaves=[];let berryVertices=0;
  for(let i=0;i<position.count;i++){
   if(Math.abs(aUV2.getX(i)-.37)<1e-5)berryVertices++;
   else stemsAndLeaves.push(position.getX(i),position.getY(i),position.getZ(i));
  }
  return {stemsAndLeaves,berryVertices};
 };
 const full=shrubParts(ripe),bare=shrubParts(picked);
 assert.deepEqual(full.stemsAndLeaves,bare.stemsAndLeaves);
 assert(bare.berryVertices>0);assert.equal(bare.berryVertices*14,full.berryVertices);
 const loaded=new Voyage({clock:state.clock,cool:{...state.cool}});
 const fresh={...berries,mesh:art.mesh(ripe,berries.x,0,berries.z)};
 art.fruitSites=[fresh];art.updateFruit(loaded);assert.equal(fresh.mesh.geometry,picked);
 const {SeaLife}=await import('../src/expedition/SeaLife.js');
 const player={position:new Vector3(fresh.x,3,fresh.z),mode:'walk'};
 const sea=new SeaLife({state:loaded,art:{points:[fresh]},app:{player}});
 loaded.clock=loaded.cool[fresh.id]-1;sea.update(1.2);art.updateFruit(loaded);assert.equal(fresh.mesh.geometry,picked);
 loaded.clock+=1.2;sea.update(1.2);art.updateFruit(loaded);assert.equal(fresh.mesh.geometry,picked);
 player.position.x+=30;loaded.clock+=2.5;sea.update(1.2);art.updateFruit(loaded);assert.equal(fresh.mesh.geometry,ripe);
 player.position.x=fresh.x;sea.update(1.2);art.updateFruit(loaded);assert.equal(fresh.mesh.geometry,ripe);
 const b={id:'B01',uid:13,x:0,y:0,z:0,yaw:0};
 const preview=art.build(b,true),built=art.build(b);
 assert.equal(preview.children.length,1);assert.equal(built.children.length,1);
 const a=preview.ownedGeometry,m=built.ownedGeometry;
 assert.deepEqual(a.attributes.position.array,m.attributes.position.array);
 assert(m.attributes.aLayer.array.includes(LAYER.RUSH_MAT)&&m.attributes.aLayer.array.includes(LAYER.ROPE));
 const min=m.boundingBox.min,max=m.boundingBox.max;
 assert(min.x>=-.5&&max.x<=.5&&min.z>=-1&&max.z<=1&&min.y>=0&&max.y<=.22);
 assert(art.drawn.has(b.uid));art.demolish(b);assert(!art.drawn.has(b.uid));
}
