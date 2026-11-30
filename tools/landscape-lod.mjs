import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MeshoptSimplifier} from 'meshoptimizer';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
const folder=new URL('../public/models/tidecliff/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('SOURCES.json',folder),'utf8'));
await MeshoptSimplifier.ready;
manifest.levels={};
for(const id of ['boulder','island_tree_02','island_tree_03','coast_rocks_02','coastal_cliff_02','railroad-vine-patch']){
 const source=await readFile(new URL(id+'.glb',folder));
 const gltf=parseGLB(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength));
 const segments=[];
 for(const primitive of gltf.meshes.flat()){
  const index=Uint32Array.from(primitive.indices),position=primitive.attributes.POSITION.array;
  for(const [ratio,error] of [[.27,.0035],[.065,.011]]){
   const goal=Math.max(12,3*Math.floor(index.length*ratio/3));
   const [result]=MeshoptSimplifier.simplify(index,position,3,goal,error,['Prune']);
   const length=Buffer.alloc(4);length.writeUInt32LE(result.length);
   segments.push(length,Buffer.from(result.buffer,result.byteOffset,result.byteLength));
  }
 }
 const data=Buffer.concat(segments),name=id+'.lod';
 await writeFile(new URL(name,folder),data);
 manifest.levels[name]={source:id+'.glb',sha256:createHash('sha256').update(data).digest('hex')};
 console.log(id,data.length);
}
await writeFile(new URL('SOURCES.json',folder),JSON.stringify(manifest,null,2)+'\n');
