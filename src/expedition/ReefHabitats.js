// The same bottom contours anchor the coral, fish nursery and dive log.
import {islands,coast} from './Archipelago.js';

const cache=new WeakMap();
export function reefHabitats(terrain){
 if(cache.has(terrain))return cache.get(terrain);
 const banks=[];
 for(const island of islands){
  const n=Math.max(5,Math.ceil(island.r/38));
  for(let i=0;i<n;i++){
   const angle=Math.PI*2*i/n+(i===0&&island.id==='first'?Math.PI/2:island.angle+.31);
   const dx=Math.cos(angle),dz=Math.sin(angle);
   const shore=island.r+coast(island,island.x+dx*island.r,island.z+dz*island.r);
   for(const [zone,depth] of [['crest',3.4],['slope',7.8],['wall',12.4]]){
    for(let r=shore+1;r<shore+90;r+=1.6){
     const x=island.x+dx*r,z=island.z+dz*r,y=terrain.heightAt(x,z);
     if(-y<depth || -y>depth+3.6)continue;
     banks.push({id:island.id+'-'+i+'-'+zone,island:island.id,name:island.name,sector:i,zone,x,z,y,angle});
     break;
    }
   }
  }
 }
 cache.set(terrain,banks);return banks;
}
