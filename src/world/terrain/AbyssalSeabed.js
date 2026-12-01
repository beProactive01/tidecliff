import {BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, Mesh} from '../../engine/index.js';
import {ShaderModule} from '../../engine/gpu/Shader.js';
import {standard} from '../../materials/Materials.js';
import {reefVolumeMask} from '../../expedition/SunkenReefVolume.js';
import {srgb as S, terrainShadingModule} from './TerrainShading.js';

export const reefVolumeMaskModule = new ShaderModule({ name:'sunken-reef-mask', code:reefVolumeMask });
let seabedModule;

export function createAbyssalSeabed(volume, terrainGPU) {
 const geometry=new BufferGeometry();
 geometry.setAttribute('position',new Float32BufferAttribute(volume.pos,3));
 geometry.setIndex(new Uint32BufferAttribute(volume.idx,1));
 geometry.computeVertexNormals();
 geometry.computeBoundingSphere();
 seabedModule ??= new ShaderModule({name:'abyssal-seabed',deps:[terrainShadingModule()],code:abyssalSurface});
 const material=standard({
  name:'South Reef · Abyssal Seabed', roughness:.84, metalness:0,
  modules:[terrainGPU.module,reefVolumeMaskModule,seabedModule],
  surface: /* wgsl */`
   if(!reefVolumeHere(in.P)){discard;}
   let bed=abyssalSeabed(in.P,normalize(in.N));
   s.albedo=bed.albedo;
   s.normal=terrainPerturbNormal(in.P,in.N,bed.relief,1.);
   s.roughness=bed.roughness;
   s.ao=bed.ao;
  `,
  shadow:'return reefVolumeHere(in.P);',
 });
 const mesh=new Mesh(geometry,material);
 mesh.name='South Reef · density field';
 mesh.castShadow=mesh.receiveShadow=true;
 mesh.staticVelocity=true;
 return mesh;
}

const abyssalSurface = /* wgsl */`
struct Seabed {
 albedo:vec3f,
 relief:f32,
 roughness:f32,
 ao:f32,
}

// Abyssal Garden W_SOLID layers a packed detail map triplanarly at low,
// medium and fine frequencies. Adapt its weights to the engine's height,
// sediment and mottling channels. The directional sand furrow is world-space.
fn abyssalTri(p:vec3f,n:vec3f,scale:f32)->vec4f{
 let w=pow(abs(n),vec3f(4.));
 let a=textureSample(terrainDetailTex,smpAniso4Repeat,p.zy*scale);
 let b=textureSample(terrainDetailTex,smpAniso4Repeat,p.xz*scale);
 let c=textureSample(terrainDetailTex,smpAniso4Repeat,p.xy*scale);
 return (a*w.x+b*w.y+c*w.z)/max(w.x+w.y+w.z,.0001);
}

fn abyssalSeabed(p:vec3f,n:vec3f)->Seabed{
 let map=terrainSplat(p.xz);
 let footprint=length(fwidth(p));
 let broad=abyssalTri(p,n,.13);
 let medium=abyssalTri(p+vec3f(2.3,4.1,1.7),n,.52);
 let fine=abyssalTri(p,n,2.4);
 let grit=textureSample(terrainDetailTex,smpAniso4Repeat,(p.xz+vec2f(p.z,-p.x)*.23)*11.7);
 let grainFade=1.0-smoothstep(.014,.095,footprint);
 let erosion=.50*broad.x+.35*medium.x+.15*fine.x;
 let bedding=p.y*.83+1.28*broad.w+.59*medium.w+.15*p.x;
 let phase=fract(bedding);
 let seam=(1.0-smoothstep(.02,.19,min(phase,1.0-phase)))*(1.0-n.y*n.y);
 let powder=smoothstep(.68,.94,n.y)*smoothstep(.41,.72,medium.w);
 let glaze=smoothstep(.44,.71,broad.y*.61+medium.w*.39);
 let rockBase=mix(${S(.29,.29,.28)},${S(.66,.59,.49)},smoothstep(.24,.70,erosion));
 let patina=mix(${S(.38,.43,.34)},${S(.60,.46,.51)},glaze);
 let encrust=smoothstep(.47,.65,medium.y*.63+broad.w*.37)*smoothstep(.26,.60,erosion);
 let stone=mix(rockBase,patina,encrust*.72)*(.85+.34*erosion-.23*seam+.12*powder);
 let rockRelief=(broad.x-.5)*.051+(medium.x-.5)*.021+(fine.x-.5)*.006-seam*.019;
 let sand=smoothstep(.38,.73,map.x+(broad.w-.5)*.22)*smoothstep(.31,.85,n.y);
 let direction=vec2f(.883,.469);
 let turn=(broad.w-.5)*.16*dot(p.xz-vec2f(-75.,2030.),vec2f(-direction.y,direction.x));
 let ripplePhase=6.2831853*(dot(p.xz,direction)*2.17+turn+(medium.w-.5)*.72);
 let bends=smoothstep(.21,.78,broad.w*.66+medium.w*.34);
 let ripple=pow(.5+.5*cos(ripplePhase+.29*sin(ripplePhase)),2.05);
 let rippleFade=1.0-smoothstep(.62,2.7,fwidth(ripplePhase));
 let pieces=smoothstep(.49,.64,.58*medium.z+.26*medium.w+.16*fine.z)*(.42+.58*map.w);
 let shells=smoothstep(.58,.76,grit.z+fine.y*.17)*grainFade;
 let blackGrit=(1.0-smoothstep(.21,.41,grit.x+.14*fine.z))*grainFade;
 let sandBase=mix(${S(.61,.53,.41)},${S(.90,.84,.69)},smoothstep(.16,.72,.54*broad.w+.46*medium.z));
 let trough=(1.0-ripple)*rippleFade*bends;
 let sandColor=mix(sandBase,${S(.55,.49,.38)},pieces*.61+trough*.16)*(1.0+.22*shells-.39*blackGrit);
 let sandRelief=(ripple-.48)*.026*rippleFade*bends+(medium.z-.46)*.018
  +(fine.z-.48)*.009+grainFade*(.0028*shells-.0017*blackGrit);
 var result:Seabed;
 result.albedo=mix(stone,sandColor,sand);
 result.relief=mix(rockRelief,sandRelief,sand);
 result.roughness=mix(.90-.12*powder,.78+pieces*.10,sand);
 result.ao=mix(1.0-.27*seam-.12*encrust,1.0-.14*pieces-.11*trough,sand);
 return result;
}
`;
