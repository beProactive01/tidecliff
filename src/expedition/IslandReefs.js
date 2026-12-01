import {plantCoastalReefGardens} from './CoastalReefGardens.js';
import {plantSunkenReef,plantSunkenReefCoral} from './SunkenReef.js';
import {extendShelf} from './Shelf.js';
import {reefHabitats} from './ReefHabitats.js';
// Coral spurs follow the islands' actual submerged contours. Sand chutes separate
// neighbouring colonies, with short seagrass beds on the sheltered side.
import { islands, coast } from './Archipelago.js';
import { mulberry32 } from '../util/Noise.js';

const crest = ['elkhorn','staghorn','scroll','finger','fire','corymbose','corymbose'];
const apron = ['plate','brainWide','scroll','lattice','plume','barrel','corymbose','pillar'];
const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function plantIslandReefs(reef, totals) {
	const rng = mulberry32(41873);
	const counts = {};
	function place(type, x, z, layer, size=1) {
		// The south beach approach has a continuous strip of open sand between its two banks.
		const inLane = z>542 && z<561 && Math.abs(x-(.9+.09*(z-552)))<1.65;
		if (inLane && layer !== 2) return;
		if (!reef.place(type, x, z, rng, { layer, allow: .18, onGround: layer === 0 || layer === 3, size })) return;
		totals[type] = (totals[type] || 0) + 1;
		counts[type] = (counts[type] || 0) + 1;
	}
	function spur(x, z, angle, colonies) {
		const cs = Math.cos(angle), sn = Math.sin(angle);
		const canopy = pick(crest, rng), lower = pick(apron, rng);
		// Limestone undercuts carry the outer colonies above the sand and shelter the meadow.
		if (-reef.terrain.heightAt(x,z)>2.6) {
			place(rng()<.42?'terrace':'slab',x,z,0,1.25);
			place('rock',x+2.2*cs,z+2.2*sn,0);
		}
		for (let i = 0; i < colonies; i++) {
			const seabed = rng() * 2 - 1;
			const across = (rng() - .5) * 8 * (1 - .4 * Math.abs(seabed));
			const along = seabed * 6;
			const px = x + cs * along - sn * across, pz = z + sn * along + cs * across;
			const depth = -reef.terrain.heightAt(px, pz);
			if (depth < 1.4 || depth > 16) continue;
			if (depth > 3 && Math.abs(across) > 2.3 && rng() < .20) {
				place(pick(['clam','starfish','urchin','halimeda'],rng),px,pz,2);
			} else if (Math.abs(across) > 2.7 && depth < 7 && rng() < .46) {
				place('grass', px, pz, 3);
			} else {
				const types = depth < 5 ? crest : apron;
				place(rng() < .48 ? (depth < 5 ? canopy : lower) : pick(types, rng), px, pz, 1, 1.15+.54*rng());
			}
		}
	}
	plantSunkenReef(reef,counts,totals);
	// Put larger outcrops down first. Colonies attach to them, with clams on the
	// lower shoulders and fans silhouetted above the crown. Leave the middle lane open.
	const gardens = [[-3.8,546.3],[4.2,546.6],[-6.4,552.8],[6.3,554.7],[-10,560],
		[32,548.7],[39,551.5],[33,557],[-42,2011],[-33,2011],[-30,2023],
		[485,75],[491,80],[-553,-131],[-560,-138],[1317,-505]];
	for (const [cx,cz] of gardens) {
		if (reef.terrain.heightAt(cx,cz)>-2.2) continue;
		place('terrace',cx,cz,0,1.20);
		place('lattice',cx+.28,cz-.14,1,.85);
		for(const [type,dx,dz,scale] of [
			['scroll',-1.05,.72,1.32],['scroll',-1.55,.23,.95],['scroll',.95,.8,.75],
			['clam',.55,1.23,1.25],['vase',1.55,-.52,1.15],['ear',.97,-1.6,1.15],
			['lattice',-1.3,-1.47,.84],['barrel',-2.3,.33,1.10],
			['anemone',-.76,1.73,.9],['urchin',1.65,1.1,.8],['starfish',2.27,1.66,.9]
		]) place(type,cx+dx,cz+dz, ['clam','starfish','urchin','anemone'].includes(type)?2:1,scale);
	}
	// Dense low thickets use the small-life layer so the shoots can lean over
	// the shoulders of the framework. Leave gaps across their short axis.
	for(const [cx,cz] of gardens){
		for(let n=0;n<22;n++){
			const u=(n%2?1:-1)*(.95+rng()*2.0), v=(rng()-.5)*5.5;
			const px=cx+u, pz=cz+v, depth=-reef.terrain.heightAt(px,pz);
			if(depth<1.6 || depth>14 || (pz>542&&pz<561&&Math.abs(px-(.9+.09*(pz-552)))<1.55))continue;
			place('corymbose',px,pz,2,.75+rng()*.72);
		}
	}
	for (const island of islands) {
		const sectors = Math.ceil(2 * Math.PI * island.r / (island.id === 'first' ? 10 : 24));
		for (let i = 0; i < sectors; i++) {
			const a = (i + .35 * rng()) * 2 * Math.PI / sectors;
			const dx = Math.cos(a), dz = Math.sin(a);
			const r = island.r + coast(island, island.x + dx * island.r, island.z + dz * island.r);
			const targetDepth = 2.5 + 7 * rng();
			for (let offset = 4; offset < 78; offset += 2) {
				const x = island.x + (r + offset) * dx, z = island.z + (r + offset) * dz;
				if (-reef.terrain.heightAt(x, z) < targetDepth) continue;
				spur(x, z, a, 21);
				break;
			}
		}
	}
	// The first swim has a paired coral garden with a sandy channel between the spurs.
	for (const [x,z] of [[-8,547],[4,547],[-5,553],[6,555],[-11,561],[3,560]]) spur(x,z,1.85,32);
	for(const bank of reefHabitats(reef.terrain)){
  const {x,z,angle,zone,sector}=bank;
  if(zone==='wall'&&sector%2)continue;
  const side=zone==='crest'?1:-1,dx=-Math.sin(angle),dz=Math.cos(angle);
  for(let j=0;j<10;j++){
   const along=(j-4.5)*1.38,across=side*(1.1+rng()*2.5);
   const px=x+dx*along+dz*across,pz=z+dz*along-dx*across;
   const type=zone==='crest'?(j%3?'chalice':'grass'):zone==='wall'?(j%2?'lattice':'barrel'):(j%3?'chalice':'scroll');
   place(type,px,pz,type==='grass'?3:1,.89+rng()*.50);
  }
 }
 for(const [x,z] of [[-3.2,547.9],[3.7,548.5],[6.8,552],[33.7,551.1],[35,555.8]]){
  place('chalice',x,z,2,1.55);
 }
 extendShelf(reef,counts,totals);
	// Kelp grows in uneven beds along the shoulders. A separate scatter seed keeps
	// the coral gardens and the expedition's sand channels in the same places.
	const kelpRng = mulberry32( 61803 );
	for ( const [ cx, cz, dx, dz, attempts, size ] of [
		[ -7.5, 553, 3.5, 3.2, 27, .98 ], [ -11, 559, 2.5, 4, 21, 1.09 ],
		[ 7.3, 551.8, 2, 3.4, 17, .88 ], [ 9.6, 556.5, 2.2, 2.3, 8, .83 ],
		[ -42, 2018.5, 3.5, 3.7, 25, 1.13 ], [ -46.4, 2024.5, 4.3, 3, 29, 1.28 ],
		[ -48.5, 2030, 2.8, 2.7, 9, .95 ],
	] ) {

		for ( let n = 0; n < attempts; n ++ ) {

			const a = kelpRng() * Math.PI * 2, r = Math.sqrt( kelpRng() );
			const x = cx + Math.cos( a ) * r * dx, z = cz + Math.sin( a ) * r * dz;
			if ( reef.terrain.heightAt( x, z ) > -2.9 ) continue;
			if ( !reef.place( 'kelp', x, z, kelpRng, { layer: 3, allow: .69, onGround: true, size } ) ) continue;
			counts.kelp = ( counts.kelp || 0 ) + 1;
			totals.kelp = ( totals.kelp || 0 ) + 1;

		}

	}
	for(const [x,z] of [[-5.8,552.2],[7.6,555],[-43,2021],[-46,2025],[35,555],[487,77]]){
  for(let i=0;i<8;i++){
   const a=i*2.4,r=.5+Math.sqrt(i)*.60;
   place(i%3?'gardenCarpet':'gardenFrond',x+Math.cos(a)*r,z+Math.sin(a)*r,3,1.20);
  }
  place('gardenBowl',x,z,2,.95);
 }
 plantSunkenReefCoral(reef,counts,totals);
 reef.coralGardens=plantCoastalReefGardens(reef,counts,totals);
 reef.islandReefCounts = counts;
}
