// Third-person equipment is driven by the two hand contacts in character-model space.
import {Matrix4,Quaternion,Vector3} from '../engine/index.js';
import {worldRotation} from '../player/BodyIK.js';
import {bindGripHand,gripCenter,gripCurl,weaponHandAxes} from '../player/GripPose.js';
import {bowNockDepth} from '../player/WeaponModels.js';

const fingers=new Vector3(),edge=new Vector3(),normal=new Vector3(),basis=new Matrix4();
const wrist=new Vector3(),bias=new Vector3(),curl=new Quaternion(),orient=new Quaternion();
function frame(out,forward,thumb){
 edge.copy(thumb).addScaledVector(forward,-thumb.dot(forward)).normalize();
 return out.setFromRotationMatrix(basis.makeBasis(edge,forward,normal.crossVectors(edge,forward)));
}
export function bindVendorGrip(skin,side,arm){
 const sockets=bindGripHand(skin,side),prefix='Bip01 '+side+' Finger';
 const knuckle=skin.nodeWorld(prefix+'2',new Vector3()).sub(arm.tip).normalize();
 const across=skin.nodeWorld(prefix+'1',new Vector3()).sub(skin.nodeWorld(prefix+'4',new Vector3()));
 const correction=frame(new Quaternion(),knuckle,across).invert().multiply(arm.rest[2]);
 const closing=new Vector3().crossVectors(knuckle,new Vector3(side==='R'?1:-1,0,0)).normalize(),joints=[];
 for(let digit=1;digit<=4;digit++)for(const [suffix,bend] of [['',.62],['1',.89],['2',.50]]){
  const index=skin.gltf.nodes.findIndex(n=>n.name===prefix+digit+suffix),r=skin.local[index].r;
  joints.push({digit,r,bend,rest:new Quaternion().fromArray(r),axis:closing.clone().applyQuaternion(worldRotation(skin,index).invert())});
 }
 return {...sockets,correction,joints};
}

export function placeGripHand(skin,arm,hand,id,primary,contact,weaponRotation,pole){
 const pinch=id==='bow'&&!primary;
 const current=worldRotation(skin,hand.wrist);
 // Express the previous knuckle-to-wrist offset in this frame's new orientation.
 gripCenter(skin,hand,bias,pinch).sub(wrist.fromArray(skin.world,hand.wrist*16+12)).applyQuaternion(current.invert());
 weaponHandAxes(id,primary,fingers,edge);
 fingers.applyQuaternion(weaponRotation);edge.applyQuaternion(weaponRotation);
 frame(orient,fingers,edge).multiply(hand.correction);
 wrist.copy(contact).sub(bias.applyQuaternion(orient));
 arm.place(wrist,pole,orient);
 for(const joint of hand.joints){
  curl.setFromAxisAngle(joint.axis,joint.bend*gripCurl(id,primary,joint.digit)).premultiply(joint.rest).toArray(joint.r);
 }
}

export function weaponContacts(id,draw,strike,mesh,grip,support){
 if(id==='bow'){
  grip.set(.12,1.30+.09*draw,.37+.08*draw);
  mesh.rotation.set(.04,Math.PI,.08+strike*.12,'YXZ');
  support.set(.013,.045,bowNockDepth(draw)).applyQuaternion(mesh.quaternion).add(grip);
  if(strike)support.z-=.08*strike;
 }else if(id==='spear'){
  grip.set(-.12+.11*strike,1.12+.04*draw+.085*strike,.10-.10*draw+.13*strike);
  mesh.rotation.set(1.20+.30*strike-.22*draw,.56-.06*strike,.02,'YXZ');
  support.set(0,.37-.18*strike,0).applyQuaternion(mesh.quaternion).add(grip);
 }else{
  grip.set(-.23-.09*draw+.15*strike,1.13+.39*draw+.11*strike,.22-.13*draw+.26*strike);
  mesh.rotation.set(.30-draw*.91+strike*1.46,.20+strike*.50,.34-draw*.28+strike*.80,'YXZ');
 }
}
