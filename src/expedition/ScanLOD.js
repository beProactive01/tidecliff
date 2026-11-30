import {BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute} from '../engine/index.js';

export const detailRanges={
 boulder:[4.5,16],island_tree_02:[4,13],island_tree_03:[4,13],
 coast_rocks_02:[16,50],coastal_cliff_02:[16,50],'railroad-vine-patch':[2,7]
};

function compactGeometry(original,indices){
 const used=[],remap=new Map(),local=new Uint32Array(indices.length);
 for(let i=0;i<indices.length;i++){
  const src=indices[i];
  if(!remap.has(src)){remap.set(src,used.length);used.push(src);}
  local[i]=remap.get(src);
 }
 const geometry=new BufferGeometry();
 for(const [name,attr] of Object.entries(original.attributes)){
  const size=attr.itemSize,values=new Float32Array(used.length*size);
  used.forEach((src,i)=>{for(let j=0;j<size;j++)values[i*size+j]=attr.array[src*size+j];});
  geometry.setAttribute(name,new Float32BufferAttribute(values,size));
 }
 geometry.setIndex(new Uint32BufferAttribute(local,1));return geometry;
}

export async function loadDetails(id,parts){
 if(!detailRanges[id])return;
 const response=await fetch(import.meta.env.BASE_URL+'models/tidecliff/'+id+'.lod');
 if(!response.ok)throw Error('读取远景模型失败 '+id);
 const data=new Uint32Array(await response.arrayBuffer());let offset=0;
 for(const part of parts.flat()){
  const levels=[part[0]];
  for(let level=1;level<=2;level++){
   const length=data[offset++];
   if(!length||length%3||offset+length>data.length)throw Error('远景模型索引无效 '+id);
   levels.push(compactGeometry(part[0],data.subarray(offset,offset+length)));offset+=length;
  }
  part.push(levels);
 }
 if(offset!==data.length)throw Error('远景模型索引未读完 '+id);
}
