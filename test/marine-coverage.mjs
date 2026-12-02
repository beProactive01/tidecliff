import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from '../src/engine/index.js';
import { islands, coast } from '../src/expedition/Archipelago.js';

// Exercise the same activation, water heights and camera culling used while diving.
// Shore transects are distributed around islands independently of docks and authored reefs.
export function checkMarineCoverage(fish, terrain) {
 const sites = [];
 function transect(area, x, z, dx, dz, length, valid = () => true) {
  const goals = [4, 18];
  for (let t = 0; t <= length && goals.length; t += 1.5) {
   const px = x + t * dx, pz = z + t * dz, depth = -terrain.heightAt(px, pz);
   if (!valid(px, pz) || depth < goals[0]) continue;
   sites.push({area, x:px, z:pz, y:-Math.min(depth * .55, goals[0] * .55)});
   goals.shift();
  }
 }
 for (const a of islands) {
  for (let k = 0; k < 8; k++) {
   const angle = (k + .21) * Math.PI / 4, dx = Math.cos(angle), dz = Math.sin(angle);
   transect(a.name, a.x, a.z, dx, dz, a.extent + 230, (x,z) => coast(a,x,z) < -1);
  }
 }
 for (const x of [-110,-55,7,58,115,174]) transect('白墙港',x,-75,0,1,370);
 // The mainland is a separate heightfield and has no Archipelago island record.
 for(let k=0;k<12;k++) {
  const a = (k+.12)*Math.PI/6;
  transect('主岛外岸',0,-395,Math.cos(a),Math.sin(a),1050);
 }
 // Sounded waypoints on the first ferry run and the salt, cape and reef routes.
 for (const [x,z] of [[65,565],[120,540],[120,420],[88,320],[40,75],[40,24],
  [280,291],[376,243],[88,771],[-224,267],[-344,243],[-752,-93],[-848,-189]]) {
  const depth = -terrain.heightAt(x,z);
  if(depth>1.4) sites.push({area:'渡船航道',x,z,y:-Math.min(depth*.52,8)});
 }
 for (const [left,right] of [[0,1],[0,2],[0,4],[1,3],[1,7],[2,5],[2,6],[4,6],[4,7]]) {
  const a = islands[left], b = islands[right];
  for (const fraction of [.25,.5,.75]) {
   const x = a.x + fraction*(b.x-a.x), z = a.z + fraction*(b.z-a.z), depth = -terrain.heightAt(x,z);
   if (depth > 12) sites.push({area:'岛间水道', x,z,y:-depth*.42});
  }
 }
 for(const [x,z] of [[-1965,-1870],[1891,-1773],[-1872,1901],[1923,1966]]) {
  const depth = -terrain.heightAt(x,z);
  for(const fraction of [.03,.25,.52,.78,.96]) sites.push({area:'远洋', x,z,y:-depth*fraction});
 }

 const counts = new Map(), failures = [];
 const camera = new PerspectiveCamera(65,16/9,.1,300), observer = new Vector3();
 const pixelScale = 720/(2*Math.tan(65*Math.PI/360));
 fish.viewHeight = 720;
 for(const site of sites) {
  const {area,x,z} = site;
  const y = Math.max(site.y,fish.floorAt(x,z)+.35);
  assert.ok(y<0,'dive sample above water');
  observer.set(x,y,z);
  camera.position.copy(observer);
  let nearest = Infinity;
  for(let k = 0; k < 4; k++) {
   camera.lookAt(x + Math.cos(k*Math.PI/2),y,z + Math.sin(k*Math.PI/2));
   fish.update(0, observer);
   fish.cull(camera);
   const b = fish.batch;
   // Draw-list entries address a packed instance record. Fading LODs encode
   // that same record index in their low 24 bits.
   for(let j = 0; j < b.visibleInstances + b.fadeInstances; j++) {
    const slot = j < b.visibleInstances ? b.list[j] : b.fadeList[j-b.visibleInstances] & 0xffffff;
    const o = slot*16, px = b.data[o], py = b.data[o+1], pz = b.data[o+2];
    const distance = Math.hypot(px-x,py-y,pz-z);
    if(distance >= nearest || py > 0 || py <= fish.floorAt(px,pz)) continue;
    if(b.data[o+3]*pixelScale/Math.max(.1,distance) < 3) continue;
    // A rock or headland between the swimmer and the fish must not count.
    let blocked = false;
    for(const t of [.25,.5,.75]) {
     if(fish.floorAt(x+t*(px-x),z+t*(pz-z)) >= y+t*(py-y)) { blocked = true; break; }
    }
    if(!blocked) nearest = distance;
   }
  }
  const result = counts.get(area) || [0,0];
  result[1]++;
  if(nearest <= 24) result[0]++;
  else failures.push([area,Math.round(x),Math.round(y),Math.round(z),Math.round(nearest)]);
  counts.set(area,result);
 }
 console.log([...counts].map(([area,[hit,total]])=> area+' '+hit+'/'+total).join(', '));
 assert.equal(counts.size,13);
 assert.deepEqual(failures,[],'No nearby visible-size fish at a sampled dive');
}
