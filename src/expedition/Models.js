import {gardenGeometry} from '../world/reef/AbyssalLife.js';
import {detailRanges,loadDetails} from './ScanLOD.js';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute} from '../engine/index.js';
import {parseGLB,decodeImage} from '../engine/loaders/GLTF.js';
import {Texture} from '../engine/gpu/Texture.js';
import {denormalize} from '../engine/math/MathUtils.js';
import {generateMipmaps} from '../engine/gpu/Mipmaps.js';
import {leafLightingModule} from '../world/vegetation/VegNodes.js';
import {standard} from '../materials/Materials.js';
const templates=new Map();
// Blade regions in the packed base-color atlases. Stems, fruit and bracts use the other tiles.
const leafRegions={
 'banana-plant':'in.uv.x < 0.75 || in.uv.y > 0.25',
 'heliconia-clump':'in.uv.x < 0.75',
 'tree-fern':'in.uv.y > 0.125',
 'split-leaf-monstera':'in.uv.x < 0.5 || in.uv.y > 0.5',
};
const leafMaterials=new Set([
 'island_tree_02_leaves','island_tree_03_leaves','mangrove_leaves_lod1','olive_leaves',
 'cypress_leaves_lod1','pine_needles_lod1','grass','grass_medium_01','grass_bermuda_01',
 'Leaf 1','Leaf 2','Orbiculate leaf shells atlas','Sun foliage','Mature foliage','Copper flush',
]);
async function prepare(id){
 const forms={'staghorn-coral':['branch',0xaa7956,.50],'purple-sea-fan':['fan',0x915c82,.68],'yellow-vase-sponge':['vase',0xd3a951,.38]};
 if(forms[id]){
  const [kind,tint,size]=forms[id],geometry=gardenGeometry(kind),material=standard({name:id,color:tint,side:'double',roughness:.8});
  geometry.scale(size,size,size);
  return ()=>{const mesh=new Mesh(geometry,material);mesh.castShadow=mesh.receiveShadow=true;return mesh;};
 }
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
 const colored=new Set(g.meshes.flat().filter(p=>p.attributes.COLOR_0).map(p=>p.material));
 const materials=await Promise.all(g.materials.map(async (m,index)=>{
  const p=m.pbrMetallicRoughness||{}, textures={}, code=[];
  const color=p.baseColorFactor||[1,1,1,1];
  code.push('s.albedo*=vec3f('+color.slice(0,3).map(n=>n.toFixed(5)).join(',')+');');
  if(p.baseColorTexture){textures.tcColor=await texture(p.baseColorTexture,true);code.push('let c=textureSample(tcColor,smpAnisoRepeat,in.uv); s.albedo*=c.rgb;');}
  if(p.metallicRoughnessTexture){textures.tcARM=await texture(p.metallicRoughnessTexture,false);code.push('let arm=textureSample(tcARM,smpAnisoRepeat,in.uv); s.roughness*=arm.g; s.metalness*=arm.b;');if(m.occlusionTexture?.index===p.metallicRoughnessTexture.index)code.push('s.ao=arm.r;');}
  if(m.normalTexture){textures.tcN=await texture(m.normalTexture,false);code.push('let n=textureSample(tcN,smpAnisoRepeat,in.uv).xyz*2.0-1.0;s.normal=perturbNormalByMap(in.P,in.N,in.uv,n);');}
  if(m.occlusionTexture&&m.occlusionTexture.index!==p.metallicRoughnessTexture?.index){textures.tcAO=await texture(m.occlusionTexture,false);code.push('s.ao=mix(1.0,textureSample(tcAO,smpAnisoRepeat,in.uv).r,'+(m.occlusionTexture.strength??1).toFixed(4)+');');}
  const cutout=m.alphaMode==='MASK',blend=m.alphaMode==='BLEND';
  const leafRegion=leafRegions[id];
  const foliage=!!leafRegion||leafMaterials.has(m.name);
  if(foliage){
   const transmit='s.translucency=vegTranslucency(s.albedo,in.N,0.22,in.P);';
   code.push(leafRegion?`if (${leafRegion}) { ${transmit} }`:transmit);
  }
  const cutoff=m.alphaCutoff??.5,opacity=color[3].toFixed(4)+(colored.has(index)?'*in.color.a':'');
  if(cutout||blend)code.push('s.alpha='+ (p.baseColorTexture?'c.a*':'')+opacity+';');
  // The temporal resolve can retain leaf coverage without locking the stem or fruit on the same atlas.
  const output=foliage&&cutout?(leafRegion?`r.velocity.z=select(0.0,1.0,${leafRegion});`:'r.velocity.z=1.0;'):undefined;
  const shadow=cutout?'return '+(p.baseColorTexture?'textureSample(tcColor,smpAnisoRepeat,in.uv).a*':'')+opacity+'>='+cutoff.toFixed(4)+';':undefined;
  return standard({name:id+'/'+m.name,side:m.doubleSided?'double':'front',roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,
   vertexColors:colored.has(index),transparent:blend,depthWrite:!blend,alphaTest:cutout?cutoff:0,shadow,output,
   defines:{FOLIAGE_TRANSMISSION:foliage,FOLIAGE_DITHER:foliage&&cutout},
   modules:foliage?[leafLightingModule]:[],textures,surface:code.join('\n')});
 }));
 const geo=g.meshes.map(ps=>ps.map(p=>{
  const v=new BufferGeometry();
  for(const [key,name] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'})){
   const a=p.attributes[key];if(!a)continue;
   const values=a.normalized?Float32Array.from(a.array,n=>denormalize(n,a.array)):a.array;
   v.setAttribute(name,new Float32BufferAttribute(values,a.itemSize));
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
