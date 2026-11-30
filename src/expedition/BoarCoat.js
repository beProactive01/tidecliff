import {mulberry32} from '../util/Noise.js';

// Use the same skin weights as the surface beneath each tuft. The silhouette
// follows the shoulders and chest even in a rooting or turning animation.
export async function boarCoat(gltf){
 const response=await fetch(import.meta.env.BASE_URL+'models/tidecliff/boar-coat.webp');
 if(!response.ok)throw Error('野猪冬毛图集加载失败');
 const skin=gltf.materials.find(m=>m.name==='pig'),ref=skin.pbrMetallicRoughness.baseColorTexture;
 gltf.images[gltf.textures[ref.index].source]={mimeType:'image/webp',bytes:new Uint8Array(await response.arrayBuffer())};
 const mesh=gltf.meshes[gltf.nodes.find(n=>n.skin!==undefined&&n.mesh!==undefined).mesh];
 const source=mesh[0].attributes,xyz=source.POSITION.array,norm=source.NORMAL.array;
 const joints=source.JOINTS_0.array,weight=source.WEIGHTS_0.array;
 const rng=mulberry32(2918),pos=[],normal=[],uv=[],bones=[],weights=[],indices=[];
 for(let i=0;i<xyz.length;i+=3){
  const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
  const shoulder=Math.exp(-((z-.23)**2)/.16),back=Math.max(0,(y-.06)/.36);
  xyz[i+1]+=.088*shoulder*back*back;
  xyz[i]*=1-.12*Math.max(0,-z-.16);
  xyz[i+2]+=.075*Math.max(0,(z-.55)/.45);
  if(y<-.16||z>.74||norm[i+1]<-.53||rng()>.44)continue;
  const w=.0014+rng()*.0032,len=(.011+rng()*.019)*(1+.91*back*shoulder);
  const nx=norm[i],ny=norm[i+1],nz=norm[i+2],start=pos.length/3;
  const bx=xyz[i]+nx*.001,by=xyz[i+1]+ny*.001,bz=xyz[i+2]+nz*.001;
  const acrossX=ny,acrossY=-nx;
  for(const [t,side,shade] of [[0,-1,0],[0,1,0],[.55,.48,.4],[1,0,1]]){
   pos.push(bx+nx*t*len+side*w*acrossX,by+ny*t*len+side*w*acrossY,bz+nz*t*len-t*len*.75);
   normal.push(nx,ny,nz);uv.push(shade,.25+.65*rng());
   for(let k=0;k<4;k++){bones.push(joints[i/3*4+k]);weights.push(weight[i/3*4+k]);}
  }
  indices.push(start,start+1,start+2,start,start+2,start+3);
 }
 const attribute=(array,itemSize)=>({array:new Float32Array(array),itemSize});
 mesh.push({mode:4,material:gltf.materials.length,indices:new Uint32Array(indices),attributes:{
  POSITION:attribute(pos,3),NORMAL:attribute(normal,3),TEXCOORD_0:attribute(uv,2),
  JOINTS_0:{array:new Uint16Array(bones),itemSize:4},WEIGHTS_0:attribute(weights,4)
 }});
 gltf.materials.push({name:'bristles',doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.88}});
 return gltf;
}
