import {detailRanges,loadDetails} from './ScanLOD.js';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute} from '../engine/index.js';
import {parseGLB,decodeImage} from '../engine/loaders/GLTF.js';
import {Texture} from '../engine/gpu/Texture.js';
import {generateMipmaps} from '../engine/gpu/Mipmaps.js';
import {commonModule} from '../engine/render/wgsl/common.js';
import {standard} from '../materials/Materials.js';
const templates=new Map();
const tropicalLeaves=new Set(['banana-plant','tree-fern','split-leaf-monstera','heliconia-clump']);
async function prepare(id){
 const response=await fetch(import.meta.env.BASE_URL+'models/tidecliff/'+id+'.glb');
 if(!response.ok) throw Error('模型加载失败 '+id);
 const g=parseGLB(await response.arrayBuffer()), images=new Map();
 function texture(ref,srgb){
  const key=ref.index+'/'+srgb;
  if(!images.has(key)) images.set(key,(async()=>{
   const source=g.images[g.textures[ref.index].source], pixels=await decodeImage(source.bytes,source.mimeType);
   const tex=new Texture({label:id+key,...pixels,format:srgb?'rgba8unorm-srgb':'rgba8unorm',usage:['sample','copyDst'],mips:true});
   tex.getGPU();generateMipmaps(tex);return tex;
  })());
  return images.get(key);
 }
 const materials=await Promise.all(g.materials.map(async m=>{
  const p=m.pbrMetallicRoughness||{}, textures={}, code=[];
  const color=p.baseColorFactor||[1,1,1,1];
  code.push('s.albedo=vec3f('+color.slice(0,3).map(n=>n.toFixed(5)).join(',')+');');
  if(p.baseColorTexture){textures.tcColor=await texture(p.baseColorTexture,true);code.push('let c=textureSample(tcColor,smpAnisoRepeat,in.uv); s.albedo*=c.rgb;');}
  if(p.metallicRoughnessTexture){textures.tcARM=await texture(p.metallicRoughnessTexture,false);code.push('let arm=textureSample(tcARM,smpAnisoRepeat,in.uv); s.roughness*=arm.g; s.metalness*=arm.b;');if(m.occlusionTexture?.index===p.metallicRoughnessTexture.index)code.push('s.ao=arm.r;');}
  if(m.normalTexture){textures.tcN=await texture(m.normalTexture,false);code.push('let n=textureSample(tcN,smpAnisoRepeat,in.uv).xyz*2.0-1.0;s.normal=perturbNormalByMap(in.P,in.N,in.uv,n);');}
  if(m.occlusionTexture&&m.occlusionTexture.index!==p.metallicRoughnessTexture?.index){textures.tcAO=await texture(m.occlusionTexture,false);code.push('s.ao=mix(1.0,textureSample(tcAO,smpAnisoRepeat,in.uv).r,'+(m.occlusionTexture.strength??1).toFixed(4)+');');}
  const cutout=m.alphaMode==='MASK',blend=m.alphaMode==='BLEND';
  if(cutout && (tropicalLeaves.has(id)||m.name?.endsWith('_leaves'))) {
   // A green mask keeps the bark opaque on atlases shared by trunks and leaves.
   code.push('let leaf=smoothstep(.0,.06,s.albedo.g-min(s.albedo.r,s.albedo.b)); s.translucency=s.albedo*vec3f(.76,1.0,.49)*leaf*(.08+.24*max(0.,dot(-in.N,frame.sunDir)));');
  }
  const cutoff=m.alphaCutoff??.5,opacity=color[3].toFixed(4);
  if(cutout||blend)code.push('s.alpha='+ (p.baseColorTexture?'c.a*':'')+opacity+';');
  const shadow=cutout?'return '+(p.baseColorTexture?'textureSample(tcColor,smpAnisoRepeat,in.uv).a*':'')+opacity+'>='+cutoff.toFixed(4)+';':undefined;
  return standard({name:id+'/'+m.name,side:m.doubleSided?'double':'front',roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,
   transparent:blend,depthWrite:!blend,alphaTest:cutout?cutoff:0,shadow,modules:[commonModule],textures,surface:code.join('\n')});
 }));
 const geo=g.meshes.map(ps=>ps.map(p=>{
  const v=new BufferGeometry();
  for(const [key,name] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'})){
   const a=p.attributes[key];if(a)v.setAttribute(name,new Float32BufferAttribute(a.array,a.itemSize));
  }
  if(p.indices)v.setIndex(new Uint32BufferAttribute(p.indices,1));
  return [v,materials[p.material]];
 }));
 await loadDetails(id,geo);
 function node(i,parts){
  const n=g.nodes[i],group=new Group();group.name=n.name;
  group.position.fromArray(n.t);group.quaternion.fromArray(n.r);group.scale.fromArray(n.s);
  for(const [geometry,material,levels] of geo[n.mesh]||[]){const m=new Mesh(geometry,material);if(levels)parts.push([m,levels]);m.castShadow=m.receiveShadow=true;group.add(m);}
  for(const c of n.children)group.add(node(c,parts));
  return group;
 }
 return ()=>{
  const root=new Group(),parts=[];for(const i of g.roots)root.add(node(i,parts));
  if(parts.length){let lastLevel=0;root.updateDetail=(distance)=>{
   const [near,far]=detailRanges[id],scale=Math.max(root.scale.x,root.scale.y,root.scale.z);
   const level=distance<near*scale?0:distance<far*scale?1:2;
   if(level===lastLevel)return;for(const [mesh,levels] of parts)mesh.geometry=levels[level];lastLevel=level;
  };}
  return root;
 };
}
export async function model(id){
 if(!templates.has(id))templates.set(id,prepare(id));
 return (await templates.get(id))();
}
