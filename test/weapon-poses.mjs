import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Euler,Matrix4,PerspectiveCamera,Ray,Scene,Vector3} from '../src/engine/index.js';
import {parseGLB} from '../src/engine/loaders/GLTF.js';
import {SkinnedModel} from '../src/engine/render/Skinning.js';
import './headless.mjs';
import {GPU} from '../src/engine/gpu/GPU.js';
import {FirstPersonBody} from '../src/player/FirstPersonBody.js';
import {bindGripHand,gripCenter} from '../src/player/GripPose.js';
import {worldRotation} from '../src/player/BodyIK.js';
import {weapons} from '../src/expedition/Weapons.js';

const bytes=await readFile(new URL('../public/models/characters/joe.glb',import.meta.url));
const rig=parseGLB(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
await GPU.init({headless:true});
const skin=new SkinnedModel(rig);
const body=new FirstPersonBody(skin);
new Scene().add(body.root);
const player={position:new Vector3(),velocity:new Vector3(),camera:new PerspectiveCamera(),yaw:.37,pitch:0,
 gaitSpeed:0,gaitPhase:0,gaitForward:0,gaitSide:0,grounded:true,groundAt:()=>0};
const pose={guard:0,shot:0,duration:.52};
const state={bag:{arrow:6}};
const app={player,game:{rod:{equipped:false}},expedition:{active:true,state,encounter:{pose},book:{}}};

// Check the visible fingertip skin against the actual handle, including its wraps.
function checkFingerContact(model){
 const geometry=model.children[0].geometry,positions=geometry.attributes.position.array,indices=geometry.index?.array;
 const vertex=i=>new Vector3().fromArray(positions,(indices?.[i]??i)*3);
 const faces=[];
 for(let i=0;i<(indices?.length??positions.length/3);i+=3)faces.push([vertex(i),vertex(i+1),vertex(i+2)]);
 const palms=rig.meshes.flat().filter(part=>rig.materials[part.material].name==='body');
 for(let digit=0;digit<5;digit++){
  const node=rig.nodes.findIndex(b=>b.name==='Bip01 R Finger'+digit+'2');
  const joint=skin.skin.joints.indexOf(node);
  let nearest=Infinity;
  for(const {attributes:a} of palms){
   const {POSITION:pos,WEIGHTS_0:weight,JOINTS_0:joints}=a;
   const unit=weight.normalized?(weight.array instanceof Uint8Array?255:65535):1;
   for(let i=0;i<pos.array.length/3;i++){
    const offset=i*4;
    const slots=joints.array.subarray(offset,offset+4),influence=slots.indexOf(joint);
    if(influence<0||weight.array[offset+influence]<unit*.6)continue;
    const rest=new Vector3().fromArray(pos.array,i*3),point=new Vector3();
    for(let k=0;k<4;k++){
     const w=weight.array[offset+k]/unit;
     if(w)point.addScaledVector(rest.clone().applyMatrix4(new Matrix4().fromArray(skin.jointData,slots[k]*16)),w);
    }
    model.worldToLocal(body.root.localToWorld(point));
    const direction=new Vector3(point.x,0,point.z).normalize();
    const ray=new Ray(new Vector3(0,point.y,0),direction),hit=new Vector3();
    let surface=0;
    for(const face of faces)if(ray.intersectTriangle(...face,false,hit))surface=Math.max(surface,Math.hypot(hit.x,hit.z));
    nearest=Math.min(nearest,Math.hypot(point.x,point.z)-surface);
   }
  }
  assert(nearest>-.005&&nearest<.007,model.name+' fingertip '+digit+' gap '+nearest.toFixed(4)+' m');
 }
}

for(const id of Object.keys(weapons)){
 state.weaponSlot=pose.weapon=id;state.bag[id]=1;
 player.mode=id==='speargun'?'swim':'walk';
 player.camera.position.y=player.mode==='walk'?1.62:.162;
 const main=bindGripHand(skin,id==='bow'?'L':'R'),support=bindGripHand(skin,id==='bow'?'R':'L');
 for(const pitch of [-.42,0,.38]){
  player.pitch=pitch;
  player.camera.quaternion.setFromEuler(new Euler(pitch,player.yaw,0,'YXZ'));
  pose.swing=pose.cooldown=0;
  for(let i=0;i<45;i++)body.update(app,1/60);
  const model=body.weapon.model;
  if(pitch===0&&(id==='club'||id==='stone_sword'))checkFingerContact(model);
  const wristFrame=()=>worldRotation(skin,main.wrist).premultiply(model.quaternion.clone().invert());
  const atRest=wristFrame();
  if(id==='bow'&&pitch===0){
   const inCamera=name=>player.camera.worldToLocal(body.root.localToWorld(skin.nodeWorld('Bip01 R '+name,new Vector3())));
   const wrist=inCamera('Hand'),elbow=inCamera('Forearm');
   assert(wrist.x>.07&&wrist.y<-.08&&elbow.x>wrist.x,'draw arm obscures the middle of the view');
  }
  for(let frame=0;frame<64;frame++){
   const elapsed=frame/60;
   pose.swing=elapsed<pose.duration?elapsed:0;
   pose.cooldown=Math.max(0,weapons[id].cooldown-elapsed);
   body.update(app,1/60);
   assert(wristFrame().angleTo(atRest)<.14,id+' grip rolled independently of the handle');
   if(!body.weapon.twoHands)continue;
   const contact=body.root.localToWorld(gripCenter(skin,support,new Vector3(),id==='bow'));
   if(id==='spear'){
    const grip=model.worldToLocal(contact);
    assert(grip.y>.13&&grip.y<.51&&Math.hypot(grip.x,grip.z)<.045,'forward hand must encircle the spear shaft');
   }else{
    const socket=id==='bow'?model.userData.projectile.localToWorld(new Vector3(0,0,.65))
     :model.localToWorld(new Vector3(-.015,.035,-.20));
    assert(contact.distanceTo(socket)<.045,id+' support hand missed by '+contact.distanceTo(socket).toFixed(3)+' m at frame '+frame);
   }
   if(id==='speargun'){
    const elbow=body.root.localToWorld(skin.nodeWorld('Bip01 L Forearm',new Vector3()));
    assert(elbow.distanceTo(player.camera.position)>.18,'swimming elbow reached the camera');
   }
  }
 }
}
console.log('Five held weapon poses: fingertip contact, wrist roll, support-hand contact and swimming elbow clearance across attack and recovery.');
await GPU.queue.onSubmittedWorkDone();
process.exit(0);
