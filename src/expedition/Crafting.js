import {format,names,recipeList,stations} from './Voyage.js';

const producers=new Map();
for(const recipe of recipeList){
 if(!producers.has(recipe.out))producers.set(recipe.out,[]);
 const options=producers.get(recipe.out);
 // Prefer the ore smelts when either forge recipe can supply the same part.
 if(recipe.cost.copper_ore||recipe.cost.iron_ore)options.unshift(recipe);
 else options.push(recipe);
}

const sameVariant=(a,b)=>a.out===b.out&&Object.keys(a.cost).length===Object.keys(b.cost).length
 &&Object.entries(a.cost).every(([id,n])=>b.cost[id]===n);

export function planCraft(state,base,at,quantity=1,expected=state.recipeFor(base)){
 const draft=Object.create(state);
 draft.bag={...state.bag};
 const steps=[],active=new Set();

 function stock(item,count){
  const needed=count-(draft.bag[item]||0);
  if(needed<=0)return;
  const options=(producers.get(item)||[]).filter(recipe=>!active.has(recipe.id));
  let firstBlocker;
  for(const base of options){
   const variant=draft.recipeFor(base);
   if(variant.out!==item)continue;
   const before=options.length>1?{...draft.bag}:null;
   const start=steps.length;
   const blocker=prepare(variant,Math.ceil(needed/variant.n));
   if(!blocker)return;
   firstBlocker??=blocker;
   if(before){draft.bag=before;steps.length=start;}
  }
  if(firstBlocker?.recipe?.out===item)firstBlocker.missingPart=[[item,needed]];
  return firstBlocker||{status:'缺材料',missing:[[item,needed]]};
 }

 function prepare(recipe,times=1){
  if(recipe.tier>state.tier)return {status:'未解锁',recipe};
  if(recipe.at!=='hand'&&!at.includes(recipe.at))return {status:'缺工位',recipe};
  active.add(recipe.id);
  // Reserve supplies this recipe already has before any of its sub-recipes use them.
  const remaining=Object.entries(recipe.cost).map(([item,perCraft])=>{
   const count=perCraft*times;
   const available=Math.min(draft.bag[item]||0,count);
   if(available)draft.bag[item]-=available;
   return [item,count-available];
  });
  let blocker=recipe.id==='R07'?stock('clay_bowl',1):null;
  for(const [item,count] of remaining){
   if(blocker)break;
   if(!count)continue;
   blocker=stock(item,count);
   if(!blocker)draft.bag[item]-=count;
  }
  active.delete(recipe.id);
  if(blocker)return blocker;
  draft.bag[recipe.out]=(draft.bag[recipe.out]||0)+recipe.n*times;
  steps.push({recipe,times});
 }

 for(let i=0;i<quantity;i++){
  const recipe=draft.recipeFor(base);
  if(!sameVariant(recipe,expected))return {status:'配方有变化'};
  const blocker=prepare(recipe);
  if(blocker)return blocker;
 }
 const consumed=Object.fromEntries(Object.entries(state.bag)
  .map(([item,n])=>[item,n-(draft.bag[item]||0)]).filter(([,n])=>n>0));
 const parts={};
 for(const {recipe,times} of steps)if(recipe.id!==base.id)parts[recipe.out]=(parts[recipe.out]||0)+recipe.n*times;
 return {status:'能做',steps,consumed,parts};
}

export function craftBlocker(plan,target){
 if(plan.missing)return '还差 '+format(Object.fromEntries(plan.missing))+'。';
 const recipe=plan.recipe;
 if(plan.status==='缺工位')return recipe.id===target.id?'靠近'+stations[recipe.at]+'再做。'
  :'缺'+names[recipe.out]+'，需要'+stations[recipe.at]+'才能做。';
 if(plan.status==='未解锁')return '缺'+names[recipe.out]+'，它的图纸还没解锁。';
 return '配方有变化，重新选一下。';
}

export function craftBatch(state,base,at,quantity,expected=state.recipeFor(base)){
 const plan=planCraft(state,base,at,quantity,expected);
 if(plan.status!=='能做')return {made:0,message:craftBlocker(plan,expected)};
 // Run the same crafting path as a single recipe, including tutorial, wear and spoilage.
 const draft=Object.create(state);
 draft.bag={...state.bag};
 draft.spoilAt={...state.spoilAt};
 if(state.wear)draft.wear={...state.wear};
 if(state.lesson)draft.lesson={...state.lesson};
 for(const {recipe,times} of plan.steps){
  for(let i=0;i<times;i++){
   if(!sameVariant(draft.recipeFor(recipe),recipe))return {made:0,message:craftBlocker({},expected)};
   const message=draft.craft(recipe,at);
   if(!message.startsWith('制成 '))return {made:0,message};
  }
 }
 for(const key of ['bag','spoilAt','wear','lesson','weaponSlot']){
  if(Object.hasOwn(draft,key))state[key]=draft[key];
 }
 const made=expected.n*quantity;
 return {made,message:'制成 '+format({[expected.out]:made})};
}
