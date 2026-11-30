import {recipeList} from './Voyage.js';

const axe=recipeList.find(r=>r.out==='axe');

// The lesson follows successful actions in the normal game, including ones done early.
export function openingStep(game){
 const s=game.state,l=s.lesson;
 const mail=()=>({title:'去木屋取信',art:'parcel',site:game.art.points.find(p=>p.id==='wreck')});
 if(!l)return s.target?.id==='wreck'?mail():null;
 function gather(title,item,preferred){
  const sites=game.resourceSites.filter(p=>p.kind==='gather'&&p.gift[item]);
  const player=game.app.player.position;
  const distance=p=>Math.hypot(p.x-player.x,p.z-player.z);
  const ready=sites.filter(p=>(s.cool[p.id]||0)<=s.clock);
  const site=ready.find(p=>p.id===preferred&&distance(p)<140)
   ||ready.sort((a,b)=>distance(a)-distance(b))[0]||sites.find(p=>p.id===preferred);
  return {title,art:item,site};
 }
 const fiber=()=>gather('捡一些植物纤维','plant_fiber','first-drift');
 const tie=()=>s.bag.plant_fiber>=3?{title:'用纤维编一根绳',art:'rope',tab:'制作',recipe:'R02'}:fiber();
 if(!l.gathered)return gather('捡起沙滩上的漂木','driftwood','first-drift');
 if(!l.tied)return tie();
 if(!l.picked||(!l.ate&&!(s.bag.berries>0)))return gather('去树丛摘浆果','berries','first-berries');
 if(!l.ate)return {title:'吃一颗浆果',art:'berries',tab:'行囊',item:'berries',hotkey:'Digit1'};
 if(!l.axe&&!s.bag.axe&&!l.drank){
  if((s.bag.carpentry_wood||0)<axe.cost.carpentry_wood)return gather('到林边果丛捡木材','carpentry_wood','first-grove');
  if((s.bag.carpentry_flint||0)<axe.cost.carpentry_flint)return gather('从碎石堆捡燧石','carpentry_flint','first-quarry');
  if((s.bag.rope||0)<axe.cost.rope)return tie();
  return {title:'用木材、燧石和简绳做石斧',art:'axe',tab:'制作',recipe:axe.id};
 }
 if(!l.camped){
  if(!(s.bag.rope>0))return tie();
  if(!(s.bag.plant_fiber>=3))return fiber();
  return {title:game.plan?.id==='B01'?'在平地上铺好卧具':'用绳和纤维做卧具',art:'rope',tab:'建造',piece:'B01'};
 }
 if(!s.has('wreck'))return mail();
 if(!l.drank){
  if(!(s.bag.boiled_water>0))return gather('到水桶取饮用水','boiled_water','first-spring');
  return {title:'喝一口水',art:'boiled_water',tab:'行囊',item:'boiled_water',hotkey:'Digit2'};
 }
 return null;
}
