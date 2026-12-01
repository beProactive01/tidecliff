import {buildSunkenReefVolume,reefVolumeBounds} from './SunkenReefVolume.js';
import {mulberry32} from '../util/Noise.js';

const originX = -48, originZ = 2024;
const dx = -3 / Math.sqrt(10), dz = 1 / Math.sqrt(10);
const xMin = -110, xMax = -40, zMin = 2007, zMax = 2047;
const blend = (a, b, x) => {
 const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
 return t * t * (3 - 2 * t);
};
const bend = s => 1.07 * Math.sin(s * .16);
const width = s => 2.95 + .42 * Math.sin(s * .24 + .65);

export function sunkenReefPoint(s, offset = 0) {
 const cross = offset + bend(s);
 return [originX + dx * s + dz * cross, originZ + dz * s - dx * cross];
}

export function inSunkenReefChannel(x, z, margin = 0) {
 if (x < xMin || x > xMax || z < zMin || z > zMax) return false;
 const px = x - originX, pz = z - originZ, along = px * dx + pz * dz;
 return along > 3 && along < 51 && Math.abs(px * dz - pz * dx - bend(along)) < width(along) + margin;
}

// Derive the navigation heightfield from the same rock volume drawn by the
// renderer. The south-side coordinates and sand lane carry across both.
export function cutSunkenReef(terrain) {
 const {origin,res,heights,rock,sand,rubble,seagrass}=terrain;
 const stations=Array.from({length:58},(_,s)=>terrain.heightAt(...sunkenReefPoint(s)));
 const profile=(x,z)=>{
  const px=x-originX,pz=z-originZ;
  const along=px*dx+pz*dz, offset=px*dz-pz*dx-bend(along);
  const station=Math.min(stations.length-2,Math.max(0,Math.floor(along)));
  const progression=blend(station,station+1,along);
  return {
   along,side:Math.sign(offset),width:width(along),distance:Math.abs(offset),
   axisFloor:stations[station]+(stations[station+1]-stations[station])*progression,
   strength:blend(1,10,along)*(1-blend(44,54,along))
  };
 };
 const volume=buildSunkenReefVolume(terrain,profile);
 const {west,east,north,south}=reefVolumeBounds;
 for(let z=north;z<south;z++)for(let x=west;x<east;x++){
  const k=(z-origin)*res+x-origin;
  const [px,pz]=[x+.5,z+.5], h=profile(px,pz);
  const stone=volume.rock(px,pz), slope=h.distance-h.width;
  const apron=blend(-1.25,1,slope)*(1-blend(2.8,5.5,slope))*h.strength;
  heights[k]=volume.floor(px,pz);
  rock[k]=Math.max(rock[k],stone*.96);
  sand[k]=Math.round(sand[k]*(1-stone*.94));
  rubble[k]=Math.max(Math.round(rubble[k]*(.36+.64*stone)),Math.round(190*apron));
  seagrass[k]=Math.round(seagrass[k]*(.43+.57*apron)*(1-stone*.80));
 }
 terrain.sunkenReefMesh=volume.mesh;
}

// The two banks alternate rock spurs and colonies. Shoreward heads grow through
// taller corals and kelp, with low purple cover and sponges at the darker foot.
export function plantSunkenReef(reef, counts, totals) {
 const rng = mulberry32(304181);
 function put(name, s, side, layer, size, allow) {
  const [x,z] = sunkenReefPoint(s, side);
  if (!reef.place(name, x, z, rng, {layer, allow, size})) return;
  counts[name] = (counts[name] || 0) + 1;
  totals[name] = (totals[name] || 0) + 1;
 }

 for (const side of [-1,1]) {
  for (let s = 8; s <= 47; s += 3.15) {
   const offset = side * (width(s) + 1.2 + rng() * 1.3);
   if (s % 5 < 3.3) put('reefBed', s - .52, offset + side * 2.7, 0, 1.35 + rng() * 1.0, .55);
   for (let j = 0; j < 3; j++)
    put('reefShingle', s + (rng() - .5) * 2.7, offset - side * (1.2 + rng() * 1.6), 2, .55 + rng() * .75, .68);
  }
  for (let s = 6.4; s <= 48; s += 1.6) {
   const outer = side * (width(s) + 2.1 + rng() * 3.2);
   const pocket = side * (width(s) + .50 + rng() * 1.65);
   const types = s < 21 ? ['ribCoral','fan','chalice'] : ['ribFan','barrelDeep','wallPlate','gardenBowl'];
   put(types[Math.floor(rng() * types.length)], s, outer, 1, 1.3 + rng() * .58, .57);
   put(s % 5 < 2.7 ? 'ribCoral' : 'ribFan', s + .48, pocket, 1, 1.10 + rng() * .50, .60);
   put(s % 4 < 1.7 ? 'vase' : 'gardenCarpet', s + .72, pocket + side * .74, 2, 1.22 + rng() * .6, .70);
  }
  // Repeated shoots and recruits form patches. Larger gaps between the
  // patches expose the rock bedding and leave views across the sand.
  for (const [station,coral] of [[9,'ribCoral'],[16,'ribCoral'],[24,'ribFan'],[33,'ribCoral'],[40,'ribFan'],[46,'ribFan']]) {
   for (let j = 0; j < 8; j++) {
    const s = station + (rng() - .5) * 4.5;
    const edge = side * (width(s) + .85 + rng() * 2.5);
    put(j % 4 ? coral : 'vase', s, edge, 1, .77 + rng() * 1.04, .63);
    put(j % 3 ? 'gardenCarpet' : 'reefShingle', s + .29, edge + .62*side, 2, .84 + rng() * .69, .72);
    if (station < 43 && j < 6) {
     // Holdfasts cluster on the channel-facing lip. Growth is tall but
     // leaves may weave together, so spacing is based on the holdfast.
     const lip = side * (width(s) + .55 + rng() * 1.55);
     put('bankedKelp', s + .32, lip, 3, 1.63 + rng() * 1.36, .64);
    }
   }
  }
 }
}

// Fill the channel-facing benches after the established reef has settled.
// Alternating thickets leave open water between groups and a clear sandy lane.
export function plantSunkenReefCoral(reef, counts, totals) {
 const rng = mulberry32(539147);
 const groups = [
  [8.8,-1,'ribCoral','corymbose'], [10.2,1,'corymbose','scroll'],
  [12.5,-1,'corymbose','chalice'], [14.8,1,'ribFan','chalice'],
  [17,-1,'ribCoral','finger'],
  [21.5,1,'corymbose','ribFan'], [24.5,-1,'ribFan','lettuce'],
  [29,1,'ribCoral','chalice'], [30,-1,'ribFan','lettuce'],
  [32.8,-1,'ribCoral','corymbose'],
  [36.4,1,'ribFan','lettuce'], [40,-1,'ribFan','lattice'],
 ];
 for (const [station,side,tall,low] of groups) {
  for (let row=0;row<3;row++) for (let column=0;column<5;column++) {
   const s = station + (column-2)*.82 + (row%2)*.38 + (rng()-.5)*.47;
   const offset = width(s) + .64 + row*1.22 + rng()*.51;
   const [x,z] = sunkenReefPoint(s,side*offset);
   const name = row===0 || (row===2 && column%2===0) ? tall : low;
   const size = (row===0 ? 1.32 : .81) + rng()*.50;
   if (!reef.place(name,x,z,rng,{layer:1,allow:.76,size})) continue;
   counts[name]=(counts[name]||0)+1;
   totals[name]=(totals[name]||0)+1;
  }
 }
}
