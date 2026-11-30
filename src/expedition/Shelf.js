// Shared patches run from the back reef, over the lip, and across the outer shelf.
// Stagger neighbouring contours so a swimmer crosses gardens instead of concentric rows.
import {islands,coast} from './Archipelago.js';
import {reefHabitats} from './ReefHabitats.js';
import {mulberry32} from '../util/Noise.js';

const cache=new WeakMap();
export function shelfPatches(terrain){
 if(cache.has(terrain))return cache.get(terrain);
 const patches=[],cells=new Set(),rng=mulberry32(907131);
 function add(x,z,angle,lane){
  const depth=-terrain.heightAt(x,z);
  if(depth<2.0||depth>78)return;
  const key=Math.floor(x/15)+','+Math.floor(z/15);
  if(cells.has(key))return;
  cells.add(key);patches.push({x,z,angle,depth,lane});
 }
 for(const island of islands){
  const distances=[12,29,49,73,100,131,165,203];
  for(const [lane,d] of distances.entries()){
   const sectors=Math.ceil(2*Math.PI*(island.r+d)/(lane<3?21:29));
   for(let k=0;k<sectors;k++){
    const a=(k+.48*(lane%2)+.34*rng())*2*Math.PI/sectors;
    const cs=Math.cos(a),sn=Math.sin(a);
    const r=island.r+coast(island,island.x+island.r*cs,island.z+island.r*sn)+d+(rng()-.5)*6;
    add(island.x+cs*r,island.z+sn*r,a,lane);
   }
  }
 }
 // The original Whitewall bay has its own heightfield outside the island outlines.
 for(let z=58;z<=327;z+=25)for(let x=-100;x<=95;x+=25)
  add(x+(rng()-.5)*7,z+(rng()-.5)*7,rng()*Math.PI*2,Math.floor((z-58)/37));
 cache.set(terrain,patches);return patches;
}

const coral=new Set('chalice corymbose scroll lattice lobes brain brainWide starlet knobby pillar elkhorn staghorn finger fire plate rod whip fan plume lettuce wallPlate wire blackCoral ear fanDeep'.split(' '));
const bottom=new Set('clam starfish urchin anemone barrel tube vase rope barrelDeep cucumber conch'.split(' '));
const low=['finger','lettuce','plate','knobby','scroll'],high=['staghorn','corymbose','elkhorn','lattice','chalice'];
const deep=['fanDeep','wallPlate','wire','blackCoral','plume'];
const fauna=['clam','urchin','starfish','anemone','tube','vase','cucumber','conch'];
const pick=(items,rng)=>items[Math.floor(rng()*items.length)];

export function extendShelf(reef,counts,totals){
 const rng=mulberry32(671005);
 function seed(type,x,z,layer,scale){
  // Leave a narrow navigable sand channel off the southern beach.
  if(z>541&&z<561&&Math.abs(x-(.9+.09*(z-552)))<1.45)return false;
  if(!reef.place(type,x,z,rng,{layer,allow:layer===0?.24:.40,size:scale,onGround:layer===0||layer===3}))return false;
  counts[type]=(counts[type]||0)+1;totals[type]=(totals[type]||0)+1;return true;
 }
 // Infill next to settled adults. Count successful placements and keep their footprints
 // separate, rather than counting attempts that landed on occupied reef or dry sand.
 const old=[...reef.items.hard,...reef.items.soft];
 for(const it of old){
  const isCoral=coral.has(it.name);
  if(!isCoral&&!bottom.has(it.name)||it.y< -19)continue;
  const start=rng()*Math.PI*2;
  for(let k=0,placed=0;k<24&&placed<3;k++){
   const a=start+k*2.39996,r=1.1+rng()*2.4+.12*k;
   const x=it.x+Math.cos(a)*r,z=it.z+Math.sin(a)*r;
   const type=isCoral?(placed===0?it.name:pick(placed===1?low:high,rng)):pick(fauna,rng);
   if(seed(type,x,z,isCoral?1:2,.65+rng()*.48))placed++;
  }
 }
 for(const bank of shelfPatches(reef.terrain)){
  const {x,z,angle,depth,lane}=bank,cs=Math.cos(angle),sn=Math.sin(angle);
  // A crown at one end, low plates across its foot, then sponges and grazers.
  // Deep gardens use current-facing fans, black coral and sponge stacks.
  if(depth>7&&lane%2===0)seed('slab',x,z,0,1.6+rng());
  const assemblage=depth<15?high:depth<33?['plate','lattice','plume','chalice','scroll']:deep;
  const dominant=pick(assemblage,rng),spread=lane<3?6:9;
  const n=lane<3?24:18;
  for(let j=0;j<n;j++){
   const a=j*2.39996+rng()*.45,r=spread*Math.sqrt((j+.3)/n);
   const along=r*Math.cos(a),across=r*.68*Math.sin(a);
   const px=x-sn*along+cs*across,pz=z+cs*along+sn*across;
   const isBottom=j%4===3;
   const type=isBottom?pick(depth>30?['barrelDeep','tube','cucumber','urchin']:fauna,rng):
    j%3===0?dominant:pick(depth<12&&across>1?low:assemblage,rng);
   seed(type,px,pz,isBottom?2:1,(lane<3?.85:1.2)+rng()*.75);
  }
  if(depth>12){
   // Low fingers continue past each main crown into the sand between banks.
   // Alternate fan thickets with flattened, overlapping plates at their feet.
   for(const side of [-1,1]){
    for(let j=0;j<9;j++){
     const along=side*(6+j*.94+rng()),across=2.9*Math.sin(j*.52+angle)+(rng()-.5)*3;
     const px=x-sn*along+cs*across,pz=z+cs*along+sn*across;
     const type=j%4===0?'vase':j%3===0?'plume':depth>36?'wallPlate':j%2?'scroll':'plate';
     seed(type,px,pz,type==='vase'?2:1,1.05+rng()*.90);
    }
   }
  }
  if(depth<10)for(let j=0;j<5;j++)seed('grass',x+cs*5+(rng()-.5)*4,z+sn*5+(rng()-.5)*4,3,.85+rng()*.5);
 }
 // The sheltered lee of each surveyed crest also has a distinct invertebrate bed.
 for(const bank of reefHabitats(reef.terrain)){
  if(bank.zone!=='crest')continue;
  for(let j=0,placed=0;j<26&&placed<10;j++){
   const a=bank.angle+j*2.39996,r=3+rng()*5.5;
   if(seed(pick(fauna,rng),bank.x+r*Math.cos(a),bank.z+r*Math.sin(a),2,.82+rng()*.45))placed++;
  }
 }
}
