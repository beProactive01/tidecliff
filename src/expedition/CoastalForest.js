// A backshore succession: a clear strand, wind-pruned thickets, overlapping crowns
// and a few exposed palms. Use the same clearing test for the native and textured plants.
import { coast } from './Archipelago.js';
import { mulberry32 } from '../util/Noise.js';

const tau = 2 * Math.PI;

export function forestFloor(terrain, island, x, z) {
	const index = Math.floor(z-terrain.origin)*terrain.res + Math.floor(x-terrain.origin);
	if (terrain.path[index]>46 || terrain.rock[index]>.62 || coast(island,x,z)<island.beach*.98) return false;
	if (island.id==='first') {
		// Postbox and veranda, and a winding footpath east of the back wall.
		if (Math.abs(x-1)<4.4 && z>511 && z<531) return false;
		if (z>489 && z<517 && Math.abs(x-(5.6+.28*(516-z)))<1.55) return false;
		if (Math.hypot(x-30,z-454)<3.5) return false;
	}
	return terrain.heightAt(x,z)>1.62;
}

export function plantStrandForest(terrain,islands,out) {
	const rng=mulberry32(76531);
	function plant(kind,x,z,s,sy,angle) {
		const y=terrain.heightAt(x,z)-.08,seed=rng(),yaw=rng()*tau;
		const r={x,y,z,s,sy,yaw,la:angle,seed,l:.025,H:.035};
		if(kind==='palms'){r.sy=1;r.H=sy;r.l=.13+rng()*.23;}
		if(kind==='youngPalms')r.H=.35*s;
		if(kind==='trees'){r.H=12.5*s*sy;r.l=sy;}
		if(kind==='shrubs'){r.H=1.6*s*sy;r.l=-sy;}
		out[kind].push(r);
	}
	for(const island of islands) {
		const n=Math.ceil(island.r*tau/(island.id==='first'?10:21));
		for(let j=0;j<n;j++){
			const az=(j+rng()*.72)*tau/n,dx=Math.cos(az),dz=Math.sin(az);
			const shore=island.r+coast(island,island.x+dx*island.r,island.z+dz*island.r);
			const beach=island.beach;
			const layers=[['shrubs',1.20,1.1,.82],['youngPalms',1.38,1.04,1],
				['palms',1.57,1.03,12.3],['trees',2.08,1.03,.82],
				['shrubs',1.82,1.52,1.24],['trees',2.92,1.22,1.02]];
			for(const [kind,setback,size,height] of layers){
				const r=shore-beach*setback-rng()*2.8, side=(rng()-.5)*9;
				const x=island.x+dx*r-dz*side,z=island.z+dz*r+dx*side;
				if(!forestFloor(terrain,island,x,z))continue;
				plant(kind,x,z,size*(.78+.46*rng()),height*(.79+.48*rng()),az+.5*(rng()-.5));
			}
		}
	}
	// Above the hut the ridge carries a second, taller canopy. Some crowns break
	// the skyline while the lower layer hides the gaps between their trunks.
	const first=islands.find(a=>a.id==='first');
	for(const [x,z,H] of [[-24,502,15],[-18,497,13],[-7,493,17],[-2,499,13.8],[7,486,16],[21,495,16.7],[32,487,15],[18,504,12]]){
		if(forestFloor(terrain,first,x,z))plant('palms',x,z,1.08,H,1.03+.55*rng());
	}
}

// Sheltered pockets in the actual landing coves. One instance batch per species
// per pocket lets the near streamer drop the entire grove when the player leaves.
export function plantLandingThickets(art,islands,batch) {
	const rng=mulberry32(734662);
	const pockets=[
		['first',-11,518],['first',20,514],['first',-14,513],['first',16,513],['first',-22,505],['first',27,501],['first',-3,497],['first',36,487],['first',18,464],
		['salt',590,-28],['mangrove',-649,-147],['pine',1262,-592],['reef',42,1940],['cape',-1116,-686],
		['west',-306,902],['east',1076,1453],
	];
	const cells=new Map();
	const plants=[['tree-fern',5,.78],['banana-plant',3,.89],['split-leaf-monstera',9,.73],['heliconia-clump',8,.79],['strand-fan',6,1.15]];
	for(const [id,cx,cz] of pockets) {
		const island=islands.find(a=>a.id===id), terrain=art.app.terrainData;
		for(const [type,n,base] of plants){
			const instances=[];
			const clump=rng()*tau, ox=2.4*Math.cos(clump),oz=2.4*Math.sin(clump);
			for(let j=0;j<n;j++){
				const a=j*2.39996+rng()*.5,r=Math.sqrt(rng())*(type==='tree-fern'?8.5:5.8);
				const x=cx+ox+r*Math.cos(a),z=cz+oz+r*Math.sin(a);
				if(!forestFloor(terrain,island,x,z) || art.points.some(p=>Math.hypot(p.x-x,p.z-z)<2.1))continue;
				const scale=base*(.62+rng()*.73);
				instances.push([x,art.ground(x,z)-.045,z,a,scale]);
			}
			if(!instances.length)continue;
   // Neighbouring pockets share their foliage materials and shadow draws.
   // Bound streaming by cell so a distant landing can still drop its grove.
   const key=id+'/'+type+'/'+Math.round(cx/64)+'/'+Math.floor(cz/48);
   if(!cells.has(key))cells.set(key,{type,positions:[],centres:[]});
   const cell=cells.get(key);cell.positions.push(...instances);cell.centres.push([cx,cz]);
  }
 }
 for(const {type,positions,centres} of cells.values()){
  const x=centres.reduce((total,v)=>total+v[0],0)/centres.length;
  const z=centres.reduce((total,v)=>total+v[1],0)/centres.length;
  const radius=Math.max(...centres.map(([cx,cz])=>Math.hypot(x-cx,z-cz)));
  const trunks=['tree-fern','banana-plant'].includes(type)?positions:null;
  const slot={args:[type,x,z],range:62+radius,trunks,placements:positions};
  slot.load=async()=>{
   const obj=await batch(art,type,positions);
   for(const i of slot.felled||[])obj.hidePlant(i);
   return obj;
  };
  art.stream.push(slot);
 }
}
