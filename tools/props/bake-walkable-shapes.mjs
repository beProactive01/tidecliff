// Bake coarse shell colliders once, so doorways and wreck interiors stay open without runtime triangle tests.
import fs from 'node:fs';
import {parseGLB} from '../../src/engine/loaders/GLTF.js';
import {Matrix4,Vector3,Quaternion} from '../../src/engine/index.js';

const directory=new URL('../../public/models/tidecliff/',import.meta.url);
const output={};
for(const [id,cell] of Object.entries({'watchtower-scrap':.31,'rainmill':.26,'saltern_frame':.23,
 'shipwreck-bow':.38,'treasure-chest':.17,'camping-tent':.23,'bulkhead_wheel':.21,'palm_thatch_house':.22})){
 const file=fs.readFileSync(new URL(id+'.glb',directory));
 const glb=parseGLB(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength)),occupied=new Set();
 const key=(x,y,z)=>[x,y,z].join(',');
 function visit(index,parent){
  const n=glb.nodes[index];
  if(id==='rainmill'&&n.name.startsWith('Runner'))return;
  const transform=new Matrix4().compose(new Vector3(...n.t),new Quaternion(...n.r),new Vector3(...n.s)).premultiply(parent);
  for(const primitive of glb.meshes[n.mesh]||[]){
   const a=primitive.attributes.POSITION.array,vertices=[];
   for(let i=0;i<a.length;i+=3)vertices.push(new Vector3(a[i],a[i+1],a[i+2]).applyMatrix4(transform));
   const indices=primitive.indices||vertices.map((_,i)=>i);
   for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=[vertices[indices[i]],vertices[indices[i+1]],vertices[indices[i+2]]];
    const steps=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))/(cell*.42)));
    for(let u=0;u<=steps;u++)for(let v=0;v<=steps-u;v++){
     const pos=axis=>Math.floor((a[axis]+((b[axis]-a[axis])*u+(c[axis]-a[axis])*v)/steps)/cell);
     occupied.add(key(pos('x'),pos('y'),pos('z')));
    }
   }
  }
  for(const child of n.children)visit(child,transform);
 }
 for(const root of glb.roots)visit(root,new Matrix4());
 const boxes=[];
 for(const k of [...occupied].map(s=>s.split(',').map(Number)).sort((a,b)=>a[1]-b[1]||a[2]-b[2]||a[0]-b[0])){
  const [x,y,z]=k;if(!occupied.has(key(x,y,z)))continue;
  let w=1,d=1,h=1;
  while(occupied.has(key(x+w,y,z)))w++;
  while(Array.from({length:w},(_,i)=>occupied.has(key(x+i,y,z+d))).every(Boolean))d++;
  outer:while(true){for(let j=0;j<d;j++)for(let i=0;i<w;i++)if(!occupied.has(key(x+i,y+h,z+j)))break outer;h++;}
  for(let l=0;l<h;l++)for(let j=0;j<d;j++)for(let i=0;i<w;i++)occupied.delete(key(x+i,y+l,z+j));
  boxes.push([x,y,z,w,h,d]);
 }
 output[id]={cell,boxes};
 console.log(id,boxes.length);
}
fs.writeFileSync(new URL('../../src/expedition/prop-colliders.json',import.meta.url),JSON.stringify(output)+'\n');
