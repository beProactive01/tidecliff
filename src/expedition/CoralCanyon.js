import {buildSunkenReefVolume,coralCanyonBounds} from './SunkenReefVolume.js';

const startZ=550, centerX=33.2;
const bend=s=>1.9*Math.sin(s*.14)+.88*Math.sin(s*.32);
const width=s=>2.60+.4*Math.sin(s*.34);
const smooth=(a,b,v)=>{
 const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
 return t*t*(3-2*t);
};
export const coralCanyonPoint=(s,offset=0)=>[centerX+bend(s)+offset,startZ+s];
export function inCoralCanyonLane(x,z,margin=0) {
 if(x<27||x>40||z<550||z>588) return false;
 const s=z-startZ;
 return Math.abs(x-centerX-bend(s))<width(s)+margin;
}

export function cutCoralCanyon(terrain) {
 const {origin,res,heights,rock,sand,rubble,seagrass}=terrain;
 const floor=Array.from({length:43},(_,i)=>terrain.heightAt(...coralCanyonPoint(i)));
 const profile=(x,z)=>{
  const along=z-startZ, edge=x-centerX-bend(along);
  const at=Math.min(floor.length-2,Math.max(0,Math.floor(along)));
  const t=Math.min(1,Math.max(0,along-at));
  return {along,distance:Math.abs(edge),side:Math.sign(edge),width:width(along),
   strength:smooth(1,8,along)*(1-smooth(32,38,along)),axisFloor:floor[at]+(floor[at+1]-floor[at])*t};
 };
 const volume=buildSunkenReefVolume(terrain,profile,coralCanyonBounds);
 const {west,east,north,south}=coralCanyonBounds;
 for(let z=north;z<south;z++)for(let x=west;x<east;x++){
  const i=(z-origin)*res+x-origin, px=x+.5,pz=z+.5, q=profile(px,pz);
  const stone=volume.rock(px,pz), edge=q.distance-q.width;
  heights[i]=volume.floor(px,pz);
  rock[i]=Math.max(rock[i],stone*.92);
  sand[i]=Math.round(sand[i]*(1-stone*.94));
  const clear=(1-smooth(-.4,2.2,edge))*q.strength;
  seagrass[i]=Math.round(seagrass[i]*(1-.92*clear));
  rubble[i]=Math.max(Math.round(rubble[i]*(1-.82*clear)),Math.round(stone*119));
 }
 terrain.coralCanyonMesh=volume.mesh;
}
