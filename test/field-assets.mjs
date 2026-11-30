import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
import {fieldList} from '../src/expedition/FieldList.js';
import {vaults} from '../src/expedition/Vaults.js';
const root=new URL('../public/models/tidecliff/',import.meta.url),sources=JSON.parse(await readFile(new URL('SOURCES.json',root)));
for(const f of (await readdir(root)).filter(f=>f.endsWith('.glb'))){
 const buf=await readFile(new URL(f,root));
 assert.equal(createHash('sha256').update(buf).digest('hex'),sources.files[f],f);
 const m=parseGLB(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength));assert(m.roots.length);for(const im of m.images)assert(['image/png','image/jpeg','image/webp'].includes(im.mimeType),f);
 for(const group of m.meshes)for(const p of group){assert.equal(p.mode,4,f);assert(p.attributes.NORMAL&&p.attributes.POSITION,f);}
}
assert.equal(fieldList.length,82);assert.equal(new Set(fieldList.map(s=>s[1])).size,82);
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
