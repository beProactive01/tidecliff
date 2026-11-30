import {apparatus,operationFor,saltWaterLevel,turnDial} from '../src/expedition/FieldOperations.js';
import assert from 'node:assert/strict';
import {Voyage, pieces, recipeList} from '../src/expedition/Voyage.js';
import {openingStep} from '../src/expedition/Opening.js';
import {sites,route,resources} from '../src/expedition/Route.js';
import {TerrainData} from '../src/world/TerrainData.js';
import {islands} from '../src/expedition/Archipelago.js';
import {advancePilotage,pilotageStops,reefCorrection} from '../src/expedition/Pilotage.js';
import {landings} from '../src/expedition/Trails.js';
const terrain=new TerrainData();
assert.equal(recipeList.length,47);
assert.equal(new Set(pieces.map(p=>p.id)).size,39);
assert.equal(sites.filter(s=>/^F\d/.test(s.id)).length,12);
for(const a of islands){assert(terrain.heightAt(a.x,a.z)>1);assert(terrain.heightAt(a.x,a.z+a.r*1.5)<0);}
for(const p of sites.filter(p=>!['soundings','buoy_line','roster','wind','archive','airbox','backup','F11','reef_survey','tide_arch','mast','white_tunnel'].includes(p.id)))assert(terrain.heightAt(p.x,p.z)>-.6,p.name);
for(const end of [0,1]){
 let s=new Voyage(),clock=0;const at=['hand'];
 const craft=(out,n)=>{
  if((s.bag[out]||0)>=n)return;
  const r=recipeList.find(r=>r.out===out&&r.id!=='R31'&&r.id!=='R40'&&r.id!=='R23');
  if(!r){
   const points=resources.filter(p=>p.gift[out]&&(s.has('launch')||p.id.startsWith('port-')||p.id.startsWith('first-')));
   assert(points.length,out);for(let i=0;(s.bag[out]||0)<n;i++){const p=points[i%points.length];if((s.cool[p.id]||0)>s.clock){s.clock=s.cool[p.id];clock++;}s.gather(p);}return;
  }
  assert(s.tier>=r.tier,r.out);
  if(r.id==='R07')craft('clay_bowl',1);
  while((s.bag[out]||0)<n){for(const [k,v] of Object.entries(r.cost))craft(k,v);assert.match(s.craft(r,at),/^制成/);}
 };
 for(const p of route){
  assert.equal(s.target.id,p.id);
  if(p.id==='cut_route'&&end===0){const d=pieces.find(b=>b.id==='B25');craft('driftwood',9);s.build(d,{x:-71,z:-193,y:2,yaw:-.8});}
  if(p.camp){for(const id of ['B02','B04']){const d=pieces.find(v=>v.id===id);for(const[k,v]of Object.entries(d.cost))craft(k,v);assert.equal(s.build(d,{x:42,y:2,z:-77,yaw:0}).id,id);}at.push('fire','bench');}
  for(const [k,v] of Object.entries(p.cost||{}))craft(k,v);if(p.tool&&!s.bag[p.tool])craft(p.tool,1);
  const op=operationFor(p);if(op){const job=apparatus(s,op);for(let n=0;n<job.labels.length;n++)while(job.values[n]!==job.target[n])turnDial(s,op,n);}
  if(p.answer!==undefined){const before=JSON.stringify(s);assert(!s.visit(p,(p.answer+1)%p.choices.length).done);assert.equal(JSON.stringify(s),before);}
  const actual=p.id==='cut_route'&&end===1?sites.find(v=>v.id===p.id&&v.alternate):p;const result=s.visit(actual,p.answer??(p.choices?end:undefined));assert(result.done,p.id+' '+result.text);
  if(p.id==='forge')at.push('forge');if(p.id==='optics')at.push('optics');
  if(p.id==='zhou')s=new Voyage(JSON.parse(JSON.stringify(s)));
 }
 assert.equal(s.ending,end===0?'rescue':'stay');
 for(const id of ['letter','reply','rain_tank','rain_gauge','rain_filter','rain_gate']){const p=sites.find(p=>p.id===id);assert(s.visit(p,p.answer).done);}
 assert.equal(s.pieces.length,end===0?3:2);s.survey(0,484);assert(Object.keys(s.seen).length<30);
 console.log(s.ending,route.length,'story actions,',s.journal.length,'entries,',clock,'resource renewals');
}

// A partially worked deposit survives a save. Its final strike grants ore once.
{
 const miner=new Voyage({bag:{stone_pick:1},stamina:40});
 const seam={id:'test-copper',tool:'stone_pick',action:'凿矿',hits:3,gift:{copper_ore:4}};
 miner.strike(seam);
 const loaded=new Voyage(JSON.parse(JSON.stringify(miner)));
 loaded.strike(seam);assert.equal(loaded.bag.copper_ore,undefined);
 loaded.strike(seam);loaded.strike(seam);
 assert.equal(loaded.bag.copper_ore,4);assert.equal(loaded.wear.stone_pick,3);
 loaded.tier=3;loaded.transfer({driftwood:2});
 assert.match(loaded.craft(recipeList.find(r=>r.id==='Z01'),['forge']),/制成/);
 assert.equal(loaded.bag.copper_block,1);assert.equal(loaded.bag.copper_ore,2);
 loaded.wear.stone_pick=16;const untouched={...seam,id:'other'};
 assert.match(loaded.strike(untouched),/养护/);assert.equal(loaded.harvest.other,undefined);
}

// A player can pick fruit early, spend materials and reload halfway through the lesson.
{
 const game={state:new Voyage({lesson:{}}),app:{player:{position:{x:-6,z:528}}},resourceSites:resources,art:{points:sites}};
 const guide=()=>openingStep(game);
 const rope=recipeList.find(r=>r.id==='R02'),bed=pieces.find(p=>p.id==='B01');
 const berries=resources.find(p=>p.id==='first-berries'),pose={x:5,y:1,z:520,yaw:0};
 const s=game.state;
 assert.equal(guide().site.id,'first-drift');
 s.craft(rope,[]);s.use('berries');
 assert.deepEqual(s.lesson,{});
 s.gather(berries);s.use('berries');s.gather(guide().site);
 assert.equal(guide().recipe,rope.id);
 s.craft(rope,[]);
 assert.equal(guide().site.id,'first-grove');
 s.gather(guide().site);assert.equal(guide().site.id,'first-quarry');
 s.gather(guide().site);
 const axe=recipeList.find(r=>r.out==='axe');
 assert.equal(guide().recipe,axe.id);
 s.craft(axe,[]);
 assert.equal(s.bag.axe,1);
 assert.equal(guide().recipe,rope.id);
 s.craft(rope,[]);
 assert.equal(guide().piece,bed.id);
 s.build(bed,{err:'坡太陡'});assert.equal(s.lesson.camped,undefined);
 s.transfer({plant_fiber:-s.bag.plant_fiber});
 assert.ok(guide().site.gift.plant_fiber);
 s.gather(guide().site);
 s.build(bed,pose);
 game.state=new Voyage(JSON.parse(JSON.stringify(s)));
 assert.equal(guide().site.id,'wreck');
 game.state.visit(guide().site);
 assert.equal(guide().item,'boiled_water');
 game.state.use('boiled_water');assert.equal(guide(),null);
 assert.equal(game.state.step,1);assert.equal(game.state.pieces.length,1);
 const old=JSON.parse(JSON.stringify(game.state));
 delete old.bag.axe;delete old.lesson.axe;
 game.state=new Voyage(old);assert.equal(guide(),null);
 game.state=new Voyage();assert.equal(guide().site.id,'wreck');
 game.state.visit(guide().site);assert.equal(guide(),null);
}


// The chart's two marked tracks use the actual seabed, and passage survives a readback.
{
 const salt=landings().find(p=>p.id==='salt-dock');
 const stops=pilotageStops(salt);
 const maxHeight=path=>Math.max(...path.slice(1).map((to,i)=>{
  const from=path[i],n=Math.ceil(Math.hypot(to.x-from.x,to.z-from.z));
  return Math.max(...Array.from({length:n+1},(_,j)=>terrain.heightAt(from.x+(to.x-from.x)*j/n,from.z+(to.z-from.z)*j/n)));
 }));
 assert.ok(maxHeight(stops)<-2.5);
 assert.ok(maxHeight([stops[0],stops.at(-1)])>0);
 assert.ok(maxHeight(reefCorrection.safe)<-2.5);
 assert.ok(maxHeight(reefCorrection.old)>-1.5);
 const voyage=new Voyage();
 for(let i=1;i<stops.length-1;i++){
  assert.equal(advancePilotage(stops,voyage.firstVoyageLeg,stops[i]),i+1);
  voyage.firstVoyageLeg=i+1;
 }
 assert.equal(new Voyage(JSON.parse(JSON.stringify(voyage))).firstVoyageLeg,stops.length-1);
 assert.ok(Math.hypot(route.find(p=>p.id==='shen_reply').x-54,route.find(p=>p.id==='shen_reply').z+70)<10);
}

// The salt basins show the effect of adjusting the gates before confirmation.
{
 const s=new Voyage();
 assert.ok(saltWaterLevel(s)<0);
 const gate=apparatus(s,'salt_aid');
 gate.values.splice(0,3,0,2,1);
 assert.equal(saltWaterLevel(s),.09);
 turnDial(s,'salt_aid',2);
 assert.ok(saltWaterLevel(s)>.09);
}
