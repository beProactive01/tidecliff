import {Material} from '../engine/render/Material.js';
import {Mesh} from '../engine/scene/Mesh.js';
import {PlaneGeometry} from '../engine/geometry/index.js';
import {ShaderModule,UniformBlock} from '../engine/gpu/Shader.js';
import {LAYERS} from '../engine/render/SceneRenderer.js';
import {G} from '../engine/render/Frame.js';
import {Vector3} from '../engine/math/index.js';

// One depth-tested draw for rain in a camera-following volume.
export class Rain {
 constructor(terrain) {
  const uniforms=new UniformBlock('RainParams',{
   amount:['f32',0], travel:['vec3f',new Vector3()],
  });
  this.amount=uniforms.fields.amount;
  this.travel=uniforms.fields.travel;
  const params=new ShaderModule({name:'rainParams',uniforms,uniformName:'rain',code:/* wgsl */`
fn rainHash(n: f32) -> vec3f {
 return fract(sin(vec3f(n + 3.1, n + 19.7, n + 86.3)) * vec3f(19342.7, 39281.2, 15736.1));
}
`});
  const material=new Material({
   name:'Rain', modules:[params,terrain.module], lit:false, transparent:true,
   depthWrite:false, depthTest:true, side:'double', blending:'premultiplied',
   varyings:{vRain:'vec3f'},
   vertex:/* wgsl */`
 let h = rainHash(f32(v.instance) * 0.741);
 let size = vec3f(30.0, 14.0, 30.0);
 let localP = (fract(h + (rain.travel - frame.cameraPos) / size) - 0.5) * size;
 let p = frame.cameraPos + localP;
 let toEye = frame.cameraPos - p;
 let d = max(length(toEye), 0.1);
 let vel = vec3f(frame.windDir.x * frame.windSpeed * 0.37, -8.7, frame.windDir.y * frame.windSpeed * 0.37);
 let along = normalize(vel);
 let side = normalize(cross(along, toEye) + vec3f(0.00001));
 let pixel = d * 2.0 / (frame.proj[1][1] * frame.resolution.y);
 let width = max(0.003, pixel * 0.58);
 let halfLength = mix(0.09, 0.24, h.y) * (0.74 + rain.amount * 0.45);
 let height = max(frame.seaLevel, terrainHeightAt(p.xz));
 let edge = 1.0 - smoothstep(0.78, 1.0, max(max(abs(localP.x) / 15.0, abs(localP.z) / 15.0), abs(localP.y) / 7.0));
 let fade = edge * smoothstep(0.45, 1.8, d) * smoothstep(0.04, 0.3, p.y - height);
 let alpha = fade * smoothstep(h.x * 0.58, h.x * 0.58 + 0.18, rain.amount) * (0.095 + 0.12 * h.z);
 let corner = v.position.xy;
 v.useWorld = true;
 v.worldPos = select(vec3f(0.0, -100000.0, 0.0), p + side * width * corner.x + along * halfLength * corner.y, alpha > 0.001);
 v.prevWorldPos = v.worldPos - vel * frame.dt;
 v.worldNormal = toEye / d;
 o.vRain = vec3f(corner, alpha);
`,
   surface:/* wgsl */`
 let shape = (1.0 - abs(in.vs.vRain.x)) * (1.0 - smoothstep(0.42, 1.0, abs(in.vs.vRain.y)));
 let a = shape * in.vs.vRain.z;
 if (a < 0.004) { discard; }
 s.albedo = vec3f(0.35, 0.44, 0.49) * mix(1.0, 0.23, frame.night) * a;
 s.alpha = a;
`,
   output:'r.color = vec4f(s.albedo, s.alpha);',
  });
  const geometry=new PlaneGeometry(2,2);
  geometry.instanceCount=4500;
  this.mesh=new Mesh(geometry,material);
  this.mesh.name='Rain';
  this.mesh.frustumCulled=false;
  this.mesh.castShadow=false;
  this.mesh.receiveShadow=false;
  this.mesh.renderOrder=23;
  this.mesh.layers.set(LAYERS.TRANSPARENT);
  this.mesh.visible=false;
 }
 update(dt,amount,aboveWater) {
  this.amount.value=amount;
  this.mesh.visible=aboveWater&&amount>.005;
  if (!this.mesh.visible) return;
  const w=G.windDir.value,s=G.windSpeed.value*.37*dt,position=this.travel.value;
  position.set((position.x+w.x*s)%30,(position.y-8.7*dt)%14,(position.z+w.y*s)%30);
 }
}
