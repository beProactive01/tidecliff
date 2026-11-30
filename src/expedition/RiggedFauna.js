import {boarCoat} from './BoarCoat.js';
import {dressBoar} from './ForestAnimals.js';
import {loadGLB} from '../engine/loaders/GLTF.js';
import {SkinnedModel} from '../engine/render/Skinning.js';

const models=new Map();
// Ground speed at one playback cycle per authored clip duration, in model units.
const walkSpeed={pig:.71,'feral-goat':.68,'mountain-hare':1.21};
export async function riggedFauna(name,initial){
	const boar=name==='pig';
 if(!models.has(name)){
  const loaded=loadGLB(import.meta.env.BASE_URL+'models/tidecliff/'+name+'.glb');
  models.set(name,boar?loaded.then(boarCoat):loaded);
 }
 const options=boar?{materials:info=>({surface:info.name==='bristles'?
  's.albedo=mix(vec3f(.027,.019,.014),vec3f(.19,.125,.072),in.uv.x*in.uv.y);s.roughness=.89;':
  's.roughness=max(.78,s.roughness);'})}:{};
 const rig=await SkinnedModel.create(await models.get(name),options);
 const updateDetails=boar?dressBoar(rig):null;
	for(const m of rig.materials)m.underwaterLighting='lite';
	let layer=rig.play(initial,{from:0,fade:0});rig.update(0);updateDetails?.();
	rig.group.animateFauna=(clip,dt,groundSpeed)=>{
		if(rig.current!==clip)layer=rig.play(clip,{fade:walkSpeed[name] ? .15 : .28});
		if(walkSpeed[name] && (clip==='walk'||clip==='hop') && groundSpeed!==undefined){
			const reference=walkSpeed[name]*rig.group.scale.x;
			layer.speed=Math.min(2.65,Math.max(.12,groundSpeed/reference));
		}
		rig.update(dt);updateDetails?.();
	};
	return rig.group;
}

// Reuse the native simulated turtle. The high-detail shell and flipper animation
// follow the same animal as its distant mesh and its field journal observation.
export function updateReefTurtle(fauna,dt,player){
	const fish=fauna.app.reef.fish,group=fish.groups.find(g=>g.surveyId===22);
	if(!group)return;
	const id=group.offset,k=id*3,[x,y,z]=fish.pos.subarray(k,k+3);
	const near=group.active&&!fish.unavailable(id)&&Math.hypot(x-player.x,y-player.y,z-player.z)<17;
	if(near&&!fauna.turtleJob)fauna.turtleJob=riggedFauna('sea-turtle','swim').then(obj=>{
		fauna.app.scene.add(obj);obj.visible=false;fauna.turtle=obj;
	}).catch(e=>fauna.game.art.errors.push('海龟模型 '+e.message));
	const turtle=fauna.turtle;
	if(!turtle)return;
	turtle.visible=near;fish.detailedTurtle=near?id:null;
	if(!near)return;
	const hx=fish.head[k],hy=fish.head[k+1],hz=fish.head[k+2];
	turtle.position.set(x,y,z);
	turtle.rotation.set(-Math.asin(Math.max(-1,Math.min(1,hy))),Math.atan2(hx,hz),fish.roll[id],'YXZ');
	turtle.scale.setScalar(fish.size[id]/1.05);
	turtle.animateFauna(fish.panic[id]>.12||Math.sin(fauna.elapsed*.7)>.12?'swim':'glide',dt);
}
