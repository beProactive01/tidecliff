import assert from 'node:assert/strict';
import { Group, Vector3 } from '../src/engine/index.js';
import { FishSchools } from '../src/world/Fish.js';
import { TerrainData } from '../src/world/TerrainData.js';
import { checkMarineCoverage } from './marine-coverage.mjs';
import { WORLD } from '../src/world/WorldLayout.js';

const terrain = new TerrainData();
const fish = new FishSchools({
 parent: new Group(), terrain, center: WORLD.reef.center, radius: WORLD.reef.radius + 10
});
const observer = new Vector3(2038, -45, -937);
fish.update(1/60, observer);
const slots = fish.n;
const groups = fish.groups.filter(g => g.ocean && g.active);
assert.equal(fish.populationKey(0), 'fish-0');
const landingGroups=fish.groups.filter(g=>g.coralGarden?.endsWith('-dock'));
assert.equal(new Set(landingGroups.map(g=>g.coralGarden)).size,8,'a landing is missing nearshore fish');
const firstLanding=landingGroups[0];
assert.equal(fish.populationKey(firstLanding.offset),'fish-'+firstLanding.offset);
assert.notEqual(fish.populationKey(firstLanding.offset),fish.populationKey(firstLanding.offset+1));
for(const landing of landingGroups){
 assert.ok(landing.home.y>fish.floorAt(landing.home.x,landing.home.z)&&landing.home.y<0);
}
for (const y of [-2, -22, -45, -68, -88]) {
 assert.ok(groups.some(g => Math.abs(g.home.y - y) < 8), 'empty water layer at ' + y);
}
const g = groups.find(g => g.sp.mode === 'school' && g.home.distanceTo(observer) < 19);
assert.ok(g);
const key = fish.populationKey(g.offset);
const saved = new Set([key]);
const home = g.home.clone(), rng = g.rng, model = g.sp.model;
observer.x += 28;
fish.update(1/60, observer);
assert.equal(g.rng, rng, 'neighbouring cell reset the resident school');
observer.x += 2100;
fish.update(1/60, observer);
assert.ok(!saved.has(fish.populationKey(g.offset)), 'new residents inherited old catch cooldown');
observer.x = 2038;
fish.update(1/60, observer);
assert.equal(fish.n, slots);
assert.ok(saved.has(fish.populationKey(g.offset)), 'old catch cooldown lost on returning');
assert.equal(g.sp.model, model);
assert.ok(g.home.equals(home));
observer.set(1240, 65, -650);
fish.update(1/60, observer);
assert.ok(!fish.groups.some(g => g.ocean && g.resident), 'offshore fish spawned inland');
console.log('Open-sea water layers, bounded streaming, population identity and inland exclusion passed.');

// Walk through cell edges, change islands, and switch from omniscient simulation
// back to a player view. No frozen group inside the original radius may be missed.
for (const position of [[4,557],[31.9,557],[32.1,557],[63.9,574],[-.1,531],[-.2,528],[2038,-937],[-1590,-1120],null,[4,557]]) {
 const player = position ? new Vector3(position[0], -2, position[1]) : null;
 fish.update(0, player);
 const expected = fish.groups.filter(g => (!g.ocean || g.resident) &&
  !['escort','remora'].includes(g.sp.mode) &&
  (!player || Math.hypot(g.center.x-player.x, g.center.z-player.z) < 65+g.radius));
 assert.deepEqual(fish.activeGroups.map(g=>g.offset), expected.map(g=>g.offset));
 assert.equal(fish.groups.filter(g=>g.active).length, expected.length);
}
console.log('Cached fish activation matches the full population scan across cell edges and teleports.');

const southReef=fish.groups.filter(g=>!g.ocean&&Math.hypot(g.home.x,g.home.z-544)<46);
for(const model of ['clownfish','butterflyfish','blacktip','nurseshark']){
 const group=southReef.find(g=>g.sp.model===model);
 assert.ok(group,'missing south reef resident '+model);
 assert.ok(fish.modelKind[model]>=0);
 assert.ok(group.home.y>fish.floorAt(group.home.x,group.home.z)&&group.home.y<0);
}

// A swimmer revisiting an empty stretch of coast gets the same local population;
// pooled slots must not carry a catch from one shore or depth band into another.
observer.set(115,-2,95);
fish.update(0,observer);
const shore = fish.activeGroups.find(g=>g.populationPrefix?.startsWith('shore/') && g.home.distanceTo(observer)<24);
assert.ok(shore);
const shoreKey = fish.populationKey(shore.offset), shoreSpecies = shore.sp.model;
const shoreHome = shore.home.clone();
observer.set(2038,-45,-937);
fish.update(0,observer);
assert.notEqual(fish.populationKey(shore.offset),shoreKey);
observer.set(115,-2,95);
fish.update(0,observer);
assert.equal(fish.populationKey(shore.offset),shoreKey);
assert.equal(shore.sp.model,shoreSpecies);
assert.ok(shore.home.equals(shoreHome));
assert.equal(fish.n,slots);

// Exercise all scene-side rendering work; this Node suite omits only GPU uploads.
for(const buffer of [fish.batch.instanceBuffer,fish.batch.listBuffer,fish.batch.baseBuffer,fish.batch.indirectBuffer,
 fish.batch.fadeListBuffer,fish.batch.fadeBaseBuffer,fish.batch.fadeIndirectBuffer]) buffer.write = () => {};
checkMarineCoverage(fish, terrain);
