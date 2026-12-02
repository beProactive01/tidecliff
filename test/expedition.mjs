import {ledAway,settleSaltRescue} from '../src/expedition/SaltRescue.js';
import {apparatus,operationFor,saltWaterLevel,turnDial} from '../src/expedition/FieldOperations.js';
import assert from 'node:assert/strict';
import {Voyage, pieces, recipeList} from '../src/expedition/Voyage.js';
import {craftBatch, planCraft} from '../src/expedition/Crafting.js';
import {weapons,equippedWeapon} from '../src/expedition/Weapons.js';
import {detain,releaseDetention,reclaimKit} from '../src/expedition/Detention.js';
import {openingStep} from '../src/expedition/Opening.js';
import {sites,route,resources,firstPier} from '../src/expedition/Route.js';
import {TerrainData} from '../src/world/TerrainData.js';
import {islands} from '../src/expedition/Archipelago.js';
import {inSunkenReefChannel,sunkenReefPoint} from '../src/expedition/SunkenReef.js';
import {advancePilotage,pilotageStops,reefCorrection} from '../src/expedition/Pilotage.js';
import {landings} from '../src/expedition/Trails.js';
import {ferryCrate,ferrySignal,finishFirstFerry,firstFerryActive,moveFerryCrate} from '../src/expedition/FirstFerry.js';
const terrain=new TerrainData();
{
 const staff='水到第二格。给船打一长两短。';
 const caveTitle='低潮海拱 · 洞顶刻线';
 const caveText='石柱上的两道贝壳带之间，有一条背浪的退路。浪头盖住低门时，从旁边的高口回岸。';
 const s=new Voyage({step:2,known:{staff,tide_arch:caveText},journal:[
  {title:'去东北岸看水位尺',text:staff},
  {title:caveTitle,text:caveText},
 ]});
 assert.match(s.journal[0].text,/回栈桥把信号灯打开/);
 assert.equal(s.journal[1].title,'退潮时能进的海洞');
 assert.equal(s.journal[1].text,s.visit(sites.find(p=>p.id==='tide_arch')).text);
 const signal=s.visit(s.target);
 assert(signal.done);assert.equal(signal.choices,undefined);assert.equal(s.target.id,'harbor');
}
// The wreck-side channel opens at both ends and the parallel rock benches
// rise on each side without shifting the site or turning the slot into dry land.
{
 for(const s of [9,16,24,33,40]){
  const [x,z]=sunkenReefPoint(s);
  assert(inSunkenReefChannel(x,z)&&terrain.heightAt(x,z)<-5);
  assert(!inSunkenReefChannel(...sunkenReefPoint(s,5)));
 }
 for(const s of [9,16,24,33]){
  const h=terrain.heightAt(...sunkenReefPoint(s));
  const banks=[-7,7].map(side=>terrain.heightAt(...sunkenReefPoint(s,side)));
  assert(banks.every(height=>height>h+.9&&height<-.8), 'both reef banks rise above the sand channel');
 }
 assert(!inSunkenReefChannel(-29,2025));
 assert(!inSunkenReefChannel(...sunkenReefPoint(54)));
 const seabed=terrain.sunkenReefMesh;
 assert(seabed.nv>20000&&seabed.ni%3===0);
 assert(seabed.idx.every(i=>i<seabed.nv)&&seabed.pos.every(Number.isFinite));
}

// A shortage can lead back to a surveyed source, including after loading an old save.
{
 const player={x:-6,z:528},s=new Voyage(),rope=recipeList.find(r=>r.id==='R02');
 assert.equal(s.sourceFor('plant_fiber',resources,player),null);
 s.survey(player.x,player.z);
 const drift=s.sourceFor('plant_fiber',resources,player);assert.equal(drift.id,'first-drift');
 s.gather(drift);assert.notEqual(s.sourceFor('plant_fiber',resources,player).id,drift.id);
 assert.match(s.craft(rope,[]),/^制成/);assert.equal(s.bag.rope,1);
 const seam={id:'probe',x:player.x,z:player.z,tool:'stone_pick',gift:{copper_ore:4}};
 const near={...seam,id:'tide-probe',tool:undefined,tide:'low',x:player.x+1};
 s.bag.stone_pick=1;s.wear={stone_pick:16};s.clock=360;
 assert.equal(s.sourceFor('copper_ore',[seam,near],player).id,near.id);
 s.clock=720;s.wear.stone_pick=0;assert.equal(s.sourceFor('copper_ore',[seam,near],player).id,seam.id);
 s.harvest={[seam.id]:{spent:true}};assert.equal(s.sourceFor('copper_ore',[seam],player),null);
 const saved=new Voyage(JSON.parse(JSON.stringify(s)));assert.equal(saved.sourceFor('copper_ore',[seam,near],player).id,near.id);
 const cook=recipeList.find(r=>r.id==='R09'),bait=recipeList.find(r=>r.id==='R14');
 saved.tier=1;saved.transfer({meat:1,spoiled_food:1,salt:2});
 assert.equal(saved.recipeFor(cook).out,'roast_meat');assert.match(saved.craft(cook,['fire']),/烤肉/);
 saved.transfer({fish_raw:1});
 assert.deepEqual(saved.recipeFor(bait).cost,{spoiled_food:1,salt:1});assert.match(saved.craft(bait,[]),/^制成/);
 assert.equal(saved.bag.fish_raw,1);assert.equal(saved.bag.spoiled_food,0);
 assert.equal(saved.recipeFor(cook),cook);assert.equal(saved.recipeFor(bait),bait);
 assert.match(saved.craft(bait,[]),/^制成/);assert.equal(saved.bag.fish_raw,0);assert.equal(saved.bag.salt,0);
}
assert.equal(recipeList.length,52);
{
 const recipe=id=>recipeList.find(r=>r.out===id);
 const s=new Voyage({bag:{driftwood:4,carpentry_flint:2,plant_fiber:3}});
 assert.deepEqual(Object.keys(weapons).sort(),['bow','club','spear','speargun','stone_sword']);
 assert.equal(craftBatch(s,recipe('club'),[],1).made,1);
 assert.equal(equippedWeapon(s).id,'club');
 assert.equal(craftBatch(s,recipe('spear'),[],1).made,1);
 assert.equal(equippedWeapon(s).id,'club');
 assert.equal(s.bag.rope,0); // Intermediate rope was made and consumed.
 s.use('spear');assert.equal(equippedWeapon(s).id,'spear');
 s.use('spear');assert.equal(equippedWeapon(new Voyage(JSON.parse(JSON.stringify(s)))),null);
 assert.equal(equippedWeapon(new Voyage({bag:{spear:1}})).id,'spear');
 assert.equal(craftBatch(s,recipe('stone_sword'),[],1).made,0);
 assert.equal(craftBatch(s,recipe('arrow'),[],1).made,0);
 s.tier=2;s.transfer({carpentry_wood:2,plant_fiber:6,workshop_resin:1});
 assert.equal(craftBatch(s,recipe('bow'),[],1).made,0);
 assert.equal(craftBatch(s,recipe('bow'),['bench'],1).made,1);
 assert.equal(equippedWeapon(s),null); // Crafting respects an explicitly empty hand.
 assert.equal(craftBatch(s,recipe('arrow'),[],1).made,6);
 s.use('bow');detain(s);assert.equal(equippedWeapon(s),null);assert.equal(s.bag.arrow,0);
 const loaded=new Voyage(JSON.parse(JSON.stringify(s)));
 releaseDetention(loaded,false);assert.equal(loaded.bag.bow,0);reclaimKit(loaded);
 assert.equal(equippedWeapon(loaded).id,'bow');assert.equal(loaded.bag.arrow,6);
 reclaimKit(loaded);assert.equal(loaded.bag.arrow,6);
 loaded.bag.club=2;loaded.wear={club:15};assert(loaded.workTool('club'));
 assert.equal(loaded.bag.club,1);assert.equal(loaded.wear.club,0);
 loaded.wear.club=16;loaded.transfer({driftwood:1});assert.equal(craftBatch(loaded,recipe('club'),[],1).made,1);
 assert.equal(loaded.wear.club,0);assert.equal(loaded.bag.club,1);
 const late=new Voyage({bag:{bench_board:1,fixing_pin:2,reinforced_rope:1},tier:2});
 assert.equal(craftBatch(late,recipe('speargun'),['bench'],1).made,0);
 late.tier=3;assert.equal(craftBatch(late,recipe('speargun'),['bench'],1).made,1);
}

{
 const recipe=id=>recipeList.find(r=>r.id===id);
 const s=new Voyage({tier:2,bag:{rope:1,plant_fiber:9,workshop_resin:2},lesson:{}});
 const reinforced=recipe('R17');
 assert.deepEqual(planCraft(s,reinforced,['bench'],2).consumed,{rope:1,plant_fiber:9,workshop_resin:2});
 assert.deepEqual(planCraft(s,reinforced,['bench'],2).parts,{rope:3});
 assert.equal(planCraft(s,reinforced,[],2).recipe,reinforced);
 const before=JSON.stringify(s);
 assert.deepEqual(planCraft(s,reinforced,['bench'],3).missing,[['plant_fiber',6]]);
 assert.equal(craftBatch(s,reinforced,['bench'],3).made,0);
 assert.equal(JSON.stringify(s),before);
 assert.equal(craftBatch(s,reinforced,['bench'],2).made,2);
 assert.equal(s.bag.reinforced_rope,2);assert.equal(s.lesson.tied,true);
 assert.equal(s.bag.rope,0);assert.equal(s.bag.plant_fiber,0);
 const boards=new Voyage({tier:2,bag:{carpentry_wood:2,workshop_resin:1}});
 assert.deepEqual(planCraft(boards,recipe('R19'),['bench']).parts,{bench_board:3});
 assert.equal(craftBatch(boards,recipe('R19'),['bench'],1).made,2);
 assert.equal(boards.bag.bench_board,1);
 const soup=new Voyage({tier:1,bag:{berries:2,raw_water:2,wet_clay:2,fire_sand:1}});
 assert.deepEqual(planCraft(soup,recipe('R42'),['fire']).parts,{clay_bowl:1,boiled_water:2});
 assert.equal(craftBatch(soup,recipe('R42'),['fire'],1).made,2);
 assert.equal(soup.bag.clay_bowl,1);assert.equal(soup.bag.boiled_water,1);
 const lens=new Voyage({tier:5,bag:{lens_glass:2,mortar:2,copper:1,workshop_iron:1,workshop_resin:1}});
 const missingForge=planCraft(lens,recipe('R39'),['optics']);
 assert.equal(missingForge.status,'缺工位');assert.equal(missingForge.recipe.at,'forge');
 assert.equal(craftBatch(lens,recipe('R39'),['optics','forge'],1).made,1);
 const bait=new Voyage({tier:3,bag:{spoiled_food:1,fish_raw:1,seawater:2}});
 assert.equal(craftBatch(bait,recipe('R14'),['stove'],2).made,0);
 assert.equal(bait.bag.spoiled_food,1);assert.equal(bait.bag.seawater,2);
 assert.equal(craftBatch(bait,recipe('R14'),['stove'],1).made,4);
 assert.equal(bait.bag.fish_raw,1);assert.equal(bait.bag.salt,1);
}
assert.equal(new Set(pieces.map(p=>p.id)).size,40);
assert.equal(sites.filter(s=>/^F\d/.test(s.id)).length,18);
for(const a of islands){assert(terrain.heightAt(a.x,a.z)>1);assert(terrain.heightAt(a.x,a.z+a.r*1.5)<0);}
for(const p of sites.filter(p=>!['soundings','buoy_line','roster','wind','archive','airbox','backup','F11','reef_survey','tide_arch','mast','white_tunnel'].includes(p.id))){
 if(p.id==='harbor'){
  assert.equal(p.y,firstPier.top);
  assert(Math.abs(p.x-firstPier.x)<firstPier.width/2&&Math.abs(p.z-firstPier.z)<firstPier.length/2,p.name);
 }else if(['ferry_return','ferry-out'].includes(p.id)){
  assert.equal(p.y,2.3);assert(Math.abs(p.x-55)<1.3&&p.z>=-64&&p.z<=40,p.name);
 }else assert(terrain.heightAt(p.x,p.z)>-.6,p.name);
}
{
 const s=new Voyage({clock:125});
 for(const id of ['wreck','staff','bell']){
  const p=sites.find(v=>v.id===id);assert(s.visit(p,p.answer).done);
 }
 assert(firstFerryActive(s));assert.equal(s.firstFerry.until,180);
 assert(!s.visit(s.target).done);
 assert(terrain.heightAt(ferrySignal.x,ferrySignal.z)>4);
 const float={...ferryCrate};
 s.tick(20,false,false);moveFerryCrate(float,s);
 assert(float.z>ferryCrate.z&&terrain.heightAt(float.x,float.z)<-2);
 const old=new Voyage(JSON.parse(JSON.stringify(s)));
 delete old.firstFerry;
 assert(old.visit(old.target).done);
 const restored=new Voyage(JSON.parse(JSON.stringify(s)));
 assert.equal(restored.firstFerry.until,180);
 restored.clock=restored.firstFerry.until;
 assert.match(finishFirstFerry(restored,'crate'),/漂出了海湾/);
 assert(!restored.bag.trip_food);
 assert(restored.visit(restored.target).done);
}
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
  if(s.borrowedBoat&&['keel','planks','seams','launch'].includes(p.id))continue;
  assert.equal(s.target.id,p.id);
  if(p.id==='tang'){assert(!s.visit(p).done);assert(settleSaltRescue(s,end?'fought':'lured'));}
  if(p.id==='harbor'){
   const food=s.bag.trip_food||0;
   assert(finishFirstFerry(s,end?'signal':'crate'));
   assert.equal(s.bag.trip_food||0,food+(end?0:2));
   assert.equal(finishFirstFerry(s,'crate'),undefined);
  }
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

// The first minute opens the story and teaches water in context. A veteran's
// save can pass the staff or arrive mid-boat-build without replaying lessons.
{
 const g={state:new Voyage({lesson:{},water:58}),art:{points:sites},app:{player:{position:{x:42,z:-77}}}};
 assert.equal(openingStep(g).site.id,'wreck');
 g.state.visit(openingStep(g).site);assert.equal(openingStep(g).item,'boiled_water');
 g.state.use('boiled_water');assert.equal(openingStep(g),null);
 g.state=new Voyage({step:route.findIndex(p=>p.id==='camp'),lesson:{}});
 assert.equal(openingStep(g).piece,'B02');g.state.pieces.push({id:'B02'});assert.equal(openingStep(g).piece,'B04');
 g.app.player.position.x=300;assert.equal(openingStep(g),null);
 const hull=new Voyage({step:route.findIndex(p=>p.id==='slip')});
 assert(hull.visit(hull.target,0).done);assert.equal(hull.hull,55);assert.equal(hull.target.id,'salt_ditch');assert(hull.has('launch'));
 const built=new Voyage({step:route.findIndex(p=>p.id==='keel')});assert.equal(openingStep({...g,state:built}),null);assert(!built.visit(built.target).done);
}
{
 const people={x:0,z:0};
 assert(!ledAway(people,{x:0,z:2},{x:0,z:15}));
 assert(!ledAway(people,{x:0,z:13},{x:0,z:24}));
 assert(ledAway(people,{x:0,z:13},{x:0,z:16}));
 for(const result of ['fought','lured','evacuated']){
  const s=new Voyage({step:route.findIndex(p=>p.id==='tang')});
  assert(settleSaltRescue(s,result));const before=JSON.stringify(s);
  assert(!settleSaltRescue(s,'lured'));assert.equal(JSON.stringify(s),before);
  const restored=new Voyage(JSON.parse(before));
  assert.equal(restored.bag.trip_food||0,result==='lured'?2:0);
  assert.equal(restored.bag.warm_cloth||0,result==='fought'?1:0);
  assert(restored.visit(restored.target).done);assert.equal(restored.bag.zhou_letter,1);
 }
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

// A supply pile yields its full load once, then a third with a day-long renewal; small finds never shrink.
{
 const s=new Voyage(),pile=resources.find(p=>p.id==='port-grove'),find=resources.find(p=>p.id==='first-berries'),spring=resources.find(p=>p.id==='port-spring');
 const total=g=>Object.values(g).reduce((a,b)=>a+b,0);
 assert.equal(total(pile.gift),37);assert.ok(pile.supply&&spring.supply);assert.equal(find.supply,undefined);
 s.gather(pile);assert.equal(s.bag.plant_fiber,17);assert.equal(s.bag.berries,8);
 s.clock=s.cool[pile.id];const looted=s.gather(pile);assert.equal(s.bag.plant_fiber,22);assert.equal(s.bag.berries,10);assert.equal(s.cool[pile.id]-s.clock,2880);
 assert.match(s.resourceStatus(pile),/48 分钟.*2 个游戏日/);assert.match(looted,/植物纤维 ×5/);
 assert(s.gather(pile).includes(s.resourceStatus(pile)));
 let before=s.bag.berries;s.gather(find);assert.equal(s.bag.berries,before+4);s.clock=s.cool[find.id];s.gather(find);assert.equal(s.bag.berries,before+8);
 s.gather(spring);assert.equal(s.bag.boiled_water,2);assert.equal(s.cool[spring.id]-s.clock,150);
 s.clock=s.cool[spring.id];s.gather(spring);assert.equal(s.bag.boiled_water,3);assert.equal(s.bag.raw_water,10);assert.equal(s.cool[spring.id]-s.clock,1440);
 assert.match(s.resourceStatus(spring),/24 分钟.*1 个游戏日/);
 s.clock=s.cool[spring.id]-4.2;assert.equal(s.resourceStatus(spring),'5 秒后再来');assert(s.gather(spring).includes(s.resourceStatus(spring)));
 s.clock=s.cool[spring.id];assert.equal(s.resourceStatus(spring),'');
 assert.equal(resources.find(p=>p.id==='port-salvage').gift.copper,undefined);assert.equal(resources.find(p=>p.id==='reef-salvage').gift.copper,6);
 // An older save that is already on cooldown counts as found.
 const old=new Voyage({cool:{[pile.id]:500},clock:100});old.clock=600;old.gather(pile);assert.equal(old.bag.plant_fiber,5);
}
// Tide pools only yield around low water, and the tide note follows the same clock.
{
 const pool=resources.find(p=>p.id==='first-tide');assert.equal(pool.tide,'low');assert.equal(resources.find(p=>p.id==='reef-tangle').tide,'low');
 const t=new Voyage();assert.equal(t.tide(),1);assert.equal(t.lowTide(),false);assert.equal(t.resourceStatus(pool),'退潮时可采');assert.match(t.gather(pool),/潮水还没退/);
 t.clock=360;assert.ok(t.lowTide());assert.match(t.gather(pool),/^取得/);
 t.clock=510;assert.ok(t.lowTide());t.clock=511;assert.equal(t.lowTide(),false);
}
// Perishables spoil after a day (raw) or two (cooked); collapsing costs a night and spoils them at once.
{
 const s=new Voyage();s.transfer({fish_raw:2,meat:1,fish_cooked:1});
 s.clock=1439;s.tick(0,false,false);assert.equal(s.bag.fish_raw,2);
 s.clock=1441;s.tick(0,false,false);assert.equal(s.bag.fish_raw,0);assert.equal(s.bag.meat,0);assert.equal(s.bag.spoiled_food,3);assert.equal(s.bag.fish_cooked,1);
 s.clock=2881;s.tick(0,false,false);assert.equal(s.bag.spoiled_food,4);
 s.tier=1;s.transfer({salt:1});assert.match(s.craft(recipeList.find(r=>r.id==='R14'),[]),/^制成/);assert.equal(s.bag.fish_bait,4);assert.equal(s.bag.spoiled_food,3);
 const l=new Voyage({health:0});l.transfer({fish_raw:1,axe:1});const night=l.lostNight(22);
 assert.equal(night.skip,558);assert.ok(Math.abs(night.timeOfDay-7.3)<1e-9);assert.equal(night.spoiled,1);
 assert.equal(l.bag.fish_raw,0);assert.equal(l.bag.spoiled_food,1);assert.equal(l.bag.axe,1);assert.equal(l.health,60);assert.equal(l.stamina,50);assert.equal(l.wet,100);
 assert.equal(new Voyage().lostNight(8).skip,1398);assert.equal(new Voyage({options:{calm:true}}).lostNight(8).skip,720);
 const saved=new Voyage(JSON.parse(JSON.stringify(l)));assert.equal(saved.bag.spoiled_food,1);assert.equal(saved.bag.axe,1);assert.deepEqual(saved.found,{});assert.deepEqual(saved.spoilAt,{});
}

// Landmarks on the new terrain: hidden sites stand on land, rumour gates hold, the lookout reveals the chart, the stack is an offshore climb.
{
 for(const id of ['wreck-cove','cape-lookout','booby-stack','canoe-creek','canoe-dock'])assert(sites.some(p=>p.id===id),id);
 for(const id of ['wreck-cove','cape-lookout','booby-stack']){const p=sites.find(p=>p.id===id);assert(p.hidden&&p.rumorOf,id);}
 assert(terrain.heightAt(-78,1371)>10,'booby stack peak');
 const wreckWater=terrain.heightAt(1387,-817);assert(wreckWater<-1&&wreckWater>-5,'wreck sits in shallow water: '+wreckWater);
 const s=new Voyage(),wreck=sites.find(p=>p.id==='wreck-cove'),look=sites.find(p=>p.id==='cape-lookout');
 const r=s.visit(wreck);assert(r.done);assert.equal(s.bag.glass,2);assert.equal(s.bag.copper,2);
 assert.equal(Object.keys(s.seen).length,0);
 const cx=Math.floor(look.x/20),cz=Math.floor(look.z/20);for(let j=-16;j<=16;j++)for(let i=-16;i<=16;i++)if(i*i+j*j<=256)s.seen[(cx+i)+','+(cz+j)]=1;
 assert(Object.keys(s.seen).length>700);assert(s.visit(look).done);
 for(const [id,to] of [['canoe-creek',[-545,-170]],['canoe-dock',[-629,-207]]]){const p=sites.find(p=>p.id===id);assert.deepEqual(p.to,to);assert(terrain.heightAt(to[0],to[1])>-0.6,id+' landing');}
 const {STACKS,COVES}=await import('../src/expedition/Archipelago.js');
 for(const [x,z] of STACKS)assert(terrain.heightAt(x,z)>5,'stack '+x+','+z);
 assert.equal(COVES.length,4);
 const a=islands.find(i=>i.id==='reef');assert(Math.abs(terrain.heightAt(a.x+Math.cos(2.45)*290,a.z+Math.sin(2.45)*290)+2.4)<1,'reef lagoon floor');
}

// Content pack: survey lines, discoveries, notice boards, the trap and salt plot, mail-boat piles.
{
 const {projects,surveySites}=await import('../src/expedition/CoastalSurvey.js');
 assert.equal(projects.length,5);for(const id of ['mangrove','pine'])assert.equal(surveySites.filter(p=>p.project===id).length,4);
 for(const id of ['F13','F14','F15','F16','F17','F18']){const p=sites.find(p=>p.id===id);assert(p&&Number.isFinite(p.x),id);}
 const {boards,boardStatus,takeOffer}=await import('../src/expedition/Commission.js');
 assert.equal(boards.length,3);for(const b of boards)assert(sites.some(p=>p.kind==='board'&&p.board===b.id),b.id);
 const c=new Voyage({bag:{fish_raw:4,salt:0},clock:10});const port=boards[0];
 assert.match(takeOffer(c,port,0),/取得/);assert.equal(c.bag.fish_raw,1);assert.equal(c.bag.salt,3);assert.equal(c.bag.boiled_water,1);
 assert.match(takeOffer(c,port,0),/明天再来/);assert.equal(c.bag.fish_raw,1);
 assert.match(takeOffer(c,port,1),/还需/);c.clock=1450;assert.match(takeOffer(c,port,1),/还需/);c.transfer({empty_shell:5});assert.match(takeOffer(c,port,1),/取得/);assert.equal(c.bag.old_cloth,2);
 assert.equal(boardStatus(c,port).done[0],undefined,'a new day resets the board');
 assert.equal(new Voyage(JSON.parse(JSON.stringify(c))).boards.port.done[1],1,'board flags survive a save');
 const trap={id:'B40'};assert.equal(pieces.find(p=>p.id==='B40').cost.rope,1);
 const t=new Voyage({bag:{}});assert.match(t.armTrap(trap),/需要一颗浆果/);t.transfer({berries:1});assert.match(t.armTrap(trap),/放饵/);assert.equal(t.bag.berries,0);
 assert.match(t.emptyTrap(trap),/还不到时候/);t.clock=trap.armed+1;assert.match(t.emptyTrap(trap),/生肉 ×2/);assert.equal(trap.armed,0);assert.equal(t.bag.meat,2);
 const p=new Voyage({bag:{spoiled_food:1}});assert.match(p.harvestPlot(),/还没有菜畦/);assert.match(p.plantPlot(true),/施了肥/);assert.equal(p.plot.at,720);assert.equal(p.bag.spoiled_food,0);
 assert.match(p.harvestPlot(),/还在长/);p.clock=721;assert.match(p.harvestPlot(),/盐生菜 ×2/);assert.equal(p.plot,null);p.food=50;assert.match(p.use('salt_lettuce'),/使用了/);assert.equal(p.food,70);
 p.clock=1000;assert.match(p.plantPlot(false),/一天后/);assert.equal(p.plot.at,2440);
 for(const id of ['ferry-salt','ferry-reef','ferry-cape','ferry-out']){const f=sites.find(p=>p.id===id);assert(f&&f.kind==='ferry'&&f.fare.trip_food===3,id);if(id==='ferry-out')assert.equal(f.y,2.3,'ticket counter on the pier deck');else assert(terrain.heightAt(f.x,f.z)>-0.6,id+' on land');}
 const plot=sites.find(p=>p.id==='salt-plot');assert(plot.plot&&terrain.heightAt(plot.x,plot.z)>0);
}
