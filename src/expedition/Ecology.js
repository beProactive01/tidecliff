// Population pressure is local. Only elapsed game time advances it, including camp rests.
// Consumed actors leave a renewable patch. Resting predators cannot immediately hunt again.
export const awakeAt=(nocturnal,hour)=>nocturnal?(hour<6||hour>=18.5):(hour>=6&&hour<18.5);
export function refuge(actor){
 const angle=actor.phase*2.41;return {x:actor.hx+3.4*Math.cos(angle),z:actor.hz+3.4*Math.sin(angle)};
}
export function finishChase(state,hunter,food,caught){
 state.territories??={};const patch=state.territories[hunter.serial]??={};
 patch.until=state.clock+(caught?115:27);patch.result=caught?'在食点休息':'失去踪迹，回到掩体';
 if(caught)state.populations[food.serial]=state.clock+370;
 hunter.pursuit=0;return patch;
}
export function advanceDistant(state,actors,relations,night,hour,player){
 const epoch=Math.floor(state.clock/90);state.regionEpoch??={};
 const regions=new Map();
 for(const actor of actors){
  if(actor.boss||Math.hypot(actor.hx-player.x,actor.hz-player.z)<90)continue;
  if(!regions.has(actor.region))regions.set(actor.region,[]);
  regions.get(actor.region).push(actor);
 }
 for(const [region,list] of regions){
  const previous=state.regionEpoch[region]??epoch;
  state.regionEpoch[region]=epoch;
  if(previous>=epoch)continue;
  for(const hunter of list){
   if(!awakeAt(night.has(hunter.id),hour)||(state.territories?.[hunter.serial]?.until||0)>state.clock)continue;
   const prey=list.find(a=>a.id===relations.get(hunter.id)&&(state.populations[a.serial]||0)<=state.clock);
   if(!prey)continue;
   // Most distant encounters end at cover. A quiet predator leaves no site-wide extinction.
   finishChase(state,hunter,prey,(epoch+Math.floor(hunter.phase*3))%5===0);
  }
 }
}

export function shoreActivity(id,tide){
 if(id===46)return tide>.18?'躲进红树根穴':tide<-.18?'在退潮泥面觅食':null;
 if(id===54||id===55)return tide>.18?'回到潮线以上停栖':tide<-.18?(id===54?'涉浅水守候小鱼':'在裸露泥滩探食'):null;
 return null;
}
