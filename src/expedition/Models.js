import {gardenGeometry} from '../world/reef/AbyssalLife.js';
import {detailRanges,loadDetails} from './ScanLOD.js';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute,Uint32BufferAttribute} from '../engine/index.js';
import {parseGLB,decodeImage} from '../engine/loaders/GLTF.js';
import {Texture} from '../engine/gpu/Texture.js';
import {denormalize} from '../engine/math/MathUtils.js';
import {LinearToSRGB,SRGBToLinear} from '../engine/math/Color.js';
import {generateMipmaps} from '../engine/gpu/Mipmaps.js';
import {leafLightingModule} from '../world/vegetation/VegNodes.js';
import {terrainShadingModule} from '../world/terrain/TerrainShading.js';
import {standard} from '../materials/Materials.js';
const templates=new Map();
const externalImages=new Map();
const stoneScans=new Set(['boulder','coast_rocks_02','coastal_cliff_02','reef-rock-large']);
const premultipliedRows=[];
// Filter colour with coverage in linear light, including level zero's bilinear samples.
// Otherwise the transparent black outside a leaf bleeds through each successively smaller mip.
function premultiplyCutout(data){
 for(let i=0;i<data.length;i+=4){
  const alpha=data[i+3];
  if(alpha===255)continue;
  if(alpha===0){data[i]=data[i+1]=data[i+2]=0;continue;}
  const row=premultipliedRows[alpha]??=Uint8Array.from({length:256},(_,c)=>
   Math.round(255*LinearToSRGB(SRGBToLinear(c/255)*alpha/255)));
  data[i]=row[data[i]];data[i+1]=row[data[i+1]];data[i+2]=row[data[i+2]];
 }
}
function textureUV(ref){
 const t=ref?.extensions?.KHR_texture_transform;
 if(!t)return 'in.uv';
 const [sx,sy]=t.scale??[1,1],[ox,oy]=t.offset??[0,0],angle=t.rotation??0;
 const scaled=`(in.uv * vec2f(${sx.toFixed(7)}, ${sy.toFixed(7)}))`;
 const c=Math.cos(angle).toFixed(7),s=Math.sin(angle).toFixed(7);
 const rotated=angle?`(mat2x2f(${c}, ${s}, ${(-Math.sin(angle)).toFixed(7)}, ${c}) * ${scaled})`:scaled;
 return `(${rotated} + vec2f(${ox.toFixed(7)}, ${oy.toFixed(7)}))`;
}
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
 function texture(ref,srgb,cutout=false){
  const source=g.images[g.textures[ref.index].source];
  const external=source.uri?new URL(source.uri,response.url).href:null;
  const cache=external?externalImages:images;
  const key=(external??ref.index)+'/'+srgb+'/'+cutout;
  if(!cache.has(key))cache.set(key,(async()=>{
   let bytes=source.bytes;
   if(external){
    const file=await fetch(external);
    if(!file.ok)throw Error('材质加载失败 '+source.uri);
    bytes=await file.arrayBuffer();
   }
   const pixels=await decodeImage(bytes,source.mimeType);
   if(cutout)premultiplyCutout(pixels.data);
   const tex=new Texture({label:external??(id+key),...pixels,format:srgb?'rgba8unorm-srgb':'rgba8unorm',usage:['sample','copyDst'],mips:true});
   tex.getGPU();generateMipmaps(tex);return tex;
  })());
  return cache.get(key);
 }
 const colored=new Set(g.meshes.flat().filter(p=>p.attributes.COLOR_0).map(p=>p.material));
 const materials=await Promise.all(g.materials.map(async (m,index)=>{
  const p=m.pbrMetallicRoughness||{}, textures={}, code=[];
  const color=p.baseColorFactor||[1,1,1,1];
  const cutout=m.alphaMode==='MASK',blend=m.alphaMode==='BLEND';
  const colorUV=textureUV(p.baseColorTexture),armUV=textureUV(p.metallicRoughnessTexture),aoUV=textureUV(m.occlusionTexture);
  const modules=[];
  code.push('s.albedo*=vec3f('+color.slice(0,3).map(n=>n.toFixed(5)).join(',')+');');
  if(p.baseColorTexture){
   textures.tcColor=await texture(p.baseColorTexture,true,cutout);
   code.push(`let c=textureSample(tcColor,smpAnisoRepeat,${colorUV}); s.albedo*=${cutout?'c.rgb/max(c.a,1e-5)':'c.rgb'};`);
  }
  if(p.metallicRoughnessTexture){
   textures.tcARM=await texture(p.metallicRoughnessTexture,false);
   code.push(`let arm=textureSample(tcARM,smpAnisoRepeat,${armUV}); s.roughness*=arm.g; s.metalness*=arm.b;`);
  }
  if(m.occlusionTexture){
   const packed=m.occlusionTexture.index===p.metallicRoughnessTexture?.index&&aoUV===armUV;
   if(!packed)textures.tcAO=await texture(m.occlusionTexture,false);
   const ao=packed?'arm.r':`textureSample(tcAO,smpAnisoRepeat,${aoUV}).r`;
   code.push(`s.ao=mix(1.0,${ao},${(m.occlusionTexture.strength??1).toFixed(4)});`);
  }
  if(m.normalTexture){
   textures.tcN=await texture(m.normalTexture,false);
   const strength=(m.normalTexture.scale??1).toFixed(5);
   code.push(`let normalUV=${textureUV(m.normalTexture)};
    let n=textureSample(tcN,smpAnisoRepeat,normalUV).xyz*2.0-1.0;
    s.normal=perturbNormalByMap(in.P,in.N,normalUV,vec3f(n.xy*${strength},n.z));
    // Filtered normals shorten where many tiny facets occupy one pixel. Broaden only that highlight.
    let variance=clamp((1.0-dot(n,n)-0.025)*0.28*${strength}*${strength},0.0,0.14);
    s.roughness=sqrt(sqrt(min(1.0,pow2(pow2(s.roughness))+variance)));`);
  }
  const spec=m.extensions?.KHR_materials_specular;
  if(spec?.specularFactor!==undefined)code.push(`s.specularIntensity=${spec.specularFactor.toFixed(5)};`);
  if(stoneScans.has(id)&&p.baseColorTexture){
   modules.push(terrainShadingModule());
   code.push(`let grad=terrainImplicitGrad(in.P);
    let px=max(length(grad.dpdx),length(grad.dpdy));
    let resolved=1.0-smoothstep(0.012,0.038,px);
    let stoneUV=${colorUV};
    let du=dpdx(stoneUV); let dv=dpdy(stoneUV);
    var chip=0.0;
    if(resolved>0.0){
     let detail=terrainTriplanar(in.P,terrainTriWeights(in.N),0.68,grad);
     chip=(detail.x-0.47)*resolved;
     // Restore the scan's local contrast relative to its own coarser mip.
     let broad=textureSampleGrad(tcColor,smpAnisoRepeat,stoneUV,du*6.0,dv*6.0).rgb;
     let local=clamp((luminance(c.rgb)-luminance(broad))/(luminance(broad)+0.035),-0.45,0.45);
     s.albedo*=1.0+0.78*chip+0.55*local*resolved;
    }
    s.normal=terrainPerturbNormal(in.P,s.normal,chip*0.0022,1.0);`);
  }
  const leafRegion=leafRegions[id];
  const foliage=!!leafRegion||leafMaterials.has(m.name);
  if(foliage){
   modules.push(leafLightingModule);
   const transmit='s.translucency=vegTranslucency(s.albedo,in.N,0.22,in.P);';
   code.push(leafRegion?`if (${leafRegion}) { ${transmit} }`:transmit);
  }
  const cutoff=m.alphaCutoff??.5,opacity=color[3].toFixed(4)+(colored.has(index)?'*in.color.a':'');
  if(cutout||blend)code.push('s.alpha='+ (p.baseColorTexture?'c.a*':'')+opacity+';');
  // The temporal resolve can retain leaf coverage without locking the stem or fruit on the same atlas.
  const output=foliage&&cutout?(leafRegion?`r.velocity.z=select(0.0,1.0,${leafRegion});`:'r.velocity.z=1.0;'):undefined;
  const shadow=cutout?'return '+(p.baseColorTexture?`textureSample(tcColor,smpAnisoRepeat,${colorUV}).a*`:'')+opacity+'>='+cutoff.toFixed(4)+';':undefined;
  return standard({name:id+'/'+m.name,side:m.doubleSided?'double':'front',roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,
   vertexColors:colored.has(index),transparent:blend,depthWrite:!blend,alphaTest:cutout?cutoff:0,shadow,output,
   defines:{FOLIAGE_TRANSMISSION:foliage,FOLIAGE_DITHER:foliage&&cutout},
   modules,textures,surface:code.join('\n')});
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
