import {weapons} from './Weapons.js';
import {itemImage} from './Pack.js';
import {element,title,filters,showFilter,searchBox,detailBack,matchesQuery,compactPanel} from './Panels.js';
import {recipeList,names,stations,format} from './Voyage.js';
import {route} from './Route.js';
import {craftBatch,craftBlocker,planCraft} from './Crafting.js';

const categories=['全部','武器','能做','缺材料','缺工位','未解锁'];
function maxCrafts(s,base,at){
 let min=1,max=99;
 while(min<max){
  const n=Math.ceil((min+max)/2);
  if(planCraft(s,base,at,n).status==='能做')min=n;
  else max=n-1;
 }
 return min;
}
const description={
 rope:'用植物纤维编绳。搭棚、做工具都用得上。',
 axe:'砍树用。砍之前先留点体力。',
 stone_pick:'用来敲开矿石和岩块。',
 arrow:'一份做六支，射弓时自动从背包取。',
 boiled_water:'把水煮过再喝。需要陶碗，做完碗还在。',
 waterskin:'在淡水点装满，路上能喝三次。',
 tinder:'拿来生火。做火塘也要用。',
 flippers:'下水后游得更快。',
 air_kit:'潜水时用一次，补满氧气。',
 lens_mount:'带到主灯底下，装回灯塔。',
};
export function renderWorkshop(book){
 const g=book.game,s=g.state;
 const guideId=g.opening?.recipe;
 if(guideId&&book.craftGuide!==guideId){book.recipeSelection=guideId;book.craftFilter='全部';book.craftQuery='';}
 book.craftGuide=guideId;
 const workspace=element('section',null,'tc-manager tc-workshop');
 const layout=element('div',null,'tc-manager-layout');
 const list=element('div',null,'tc-manager-list tc-workshop-list');
 const detail=element('section',null,'tc-manager-detail');
 const station=element('span',null,'tc-manager-meta');
 const source=recipeList.map(base=>({base,recipe:s.recipeFor(base)}));
 let rows=[],selection=null,quantity=1;
 const toolbar=element('div',null,'tc-manager-tools');
 const search=searchBox('搜配方或材料',book.craftQuery,query=>{
  book.craftQuery=query;fill();
 });
 const filterBar=filters(book,categories.map(id=>({id,label:id})),id=>{
  book.craftFilter=id;layout.dataset.inspect='false';book.craftExpanded=false;fill();
 });
 toolbar.append(filterBar,search);
 layout.append(list,detail);workspace.append(title('制作',station),toolbar,layout);book.body.append(workspace);

 function fill(){
  const at=g.at();
  station.textContent=at.length===1?'手边没有工位':'附近有 '+at.filter(k=>k!=='hand').map(k=>stations[k]).join('、');
  const filter=book.craftFilter||'全部';
  showFilter(filterBar,filter);
  rows=source.filter(({recipe})=>(filter!=='全部'||recipe.tier<=s.tier)
   &&matchesQuery(book.craftQuery||'',names[recipe.out],...Object.keys(recipe.cost).map(k=>names[k])))
   .map(({base,recipe})=>{
    const plan=planCraft(s,base,at);
    return {base,recipe,plan,status:plan.status};
   })
   .filter(row=>filter==='全部'||(filter==='武器'?weapons[row.recipe.out]||row.recipe.out==='arrow':row.status===filter))
   .sort((a,b)=>(a.status==='能做'?0:1)-(b.status==='能做'?0:1)||a.recipe.tier-b.recipe.tier);
  list.replaceChildren();
  if(!rows.length){
   list.append(element('p',book.craftQuery?'没找到配方。试试物品名或材料名。':'这里暂时没有配方。','tc-manager-empty'));
   layout.dataset.inspect='false';
  }
  for(const row of rows){
   const {recipe,status}=row;
   const b=book.btn('',()=>select(row,true));b.className='tc-workshop-row';
   b.dataset.recipe=recipe.id;
   if(g.opening?.recipe===recipe.id)b.classList.add('tc-guide-choice');
   const label=element('span',null,'tc-workshop-row-text');
   label.append(element('strong',names[recipe.out]),element('small',stations[recipe.at]+(recipe.n>1?' · 每次 '+recipe.n+' 份':'')));
   const chip=element('span',status,'tc-status-chip');chip.dataset.status=status;
   b.append(itemImage(recipe.out),label,chip);list.append(b);
  }
  select(rows.find(row=>row.recipe.id===book.recipeSelection)||rows[0],book.craftExpanded&&rows.length>0);
 }
 function select(row,inspect){
  selection=row;quantity=1;
  book.recipeSelection=row?.recipe.id;
  book.craftExpanded=!!inspect;
  layout.dataset.inspect=String(!!inspect);
  for(const b of list.querySelectorAll('[data-recipe]'))b.setAttribute('aria-pressed',String(b.dataset.recipe===book.recipeSelection));
  details();
  if(inspect&&compactPanel())detail.querySelector('.tc-detail-back')?.focus({preventScroll:true});
 }
 function details(){
  detail.replaceChildren();
  const back=detailBack(book,()=>{
   layout.dataset.inspect='false';book.craftExpanded=false;
   list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  });
  detail.append(back);
  if(!selection){detail.append(element('p','从列表选一个配方。','tc-manager-empty'));return;}
  const {recipe:r,base,status,plan}=selection;
  const hero=element('header',null,'tc-detail-lead');
  const name=element('div');
  name.append(element('h3',names[r.out]),element('small','每次做 '+r.n+' 份 · '+stations[r.at]));
  hero.append(itemImage(r.out),name);
  detail.append(hero);
  const copy=weapons[r.out]?.note||description[r.out];
  if(copy)detail.append(element('p',copy,'tc-detail-copy'));
  if(r.tier>s.tier){
   const step=route.find(t=>t.tier===r.tier);
   detail.append(element('p',step?'完成「'+step.name+'」后可以做。':'先找到这张图纸。','tc-detail-notice'));
   return;
  }
  const ready=status==='能做';
  if(!ready)detail.append(element('p',craftBlocker(plan,r),'tc-detail-notice'));
  const materialList=element('ul',null,'tc-detail-materials');
  const autoParts=element('p',null,'tc-detail-notice');
  function costRows(preview){
   materialList.replaceChildren();
   const costs=preview.consumed||r.cost;
   for(const [id,need] of Object.entries(costs)){
    const count=s.bag[id]||0;
    const li=element('li');li.dataset.missing=String(count<need);
    li.append(itemImage(id),element('span',names[id]||id),element('small',count+' / '+need));
    materialList.append(li);
   }
   if(!ready&&r.id==='R07'){
    const row=element('li');row.dataset.missing=String(!s.bag.clay_bowl);
    row.append(itemImage('clay_bowl'),element('span','陶碗（用完还在）'),element('small',(s.bag.clay_bowl||0)+' / 1'));
    materialList.append(row);
   }
   const parts=format(preview.parts);
   autoParts.hidden=!parts;
   autoParts.textContent=parts?'会先做 '+parts+'。多做出来的会留在背包。':'';
  }
  detail.append(element('h4',ready?'总耗材（已有 / 消耗）':'配方材料'),materialList,autoParts);
  if(!ready){
   costRows(plan);
   const missing=plan.missing||plan.missingPart;
   if(missing){
    const locate=book.btn('去哪找材料',()=>book.shortage('制作',r,missing));locate.className='tc-primary';
    detail.append(locate);
   }
   return;
  }
  const at=g.at(),max=maxCrafts(s,base,at);
  const actions=element('div',null,'tc-craft-actions');
  const amount=element('output','1','tc-craft-qty');amount.setAttribute('aria-label','制作次数');
  const more=book.btn('+',()=>change(quantity+1));more.setAttribute('aria-label','增加制作次数');
  const less=book.btn('−',()=>change(quantity-1));less.setAttribute('aria-label','减少制作次数');
  const all=book.btn('最多',()=>change(max));
  const make=book.btn('',()=>{
   const {made,message}=craftBatch(s,base,g.at(),quantity,r);
   if(made)g.save();
   if(made&&g.opening?.recipe!==base.id&&lesson===base.id)book.close();
   else{book.open('制作');book.feedback(message);}
  });
  const lesson=g.opening?.recipe;
  make.dataset.craft=r.id;make.className='tc-primary';
  function change(n){
   quantity=Math.max(1,Math.min(max,n));
   const preview=quantity===1?plan:planCraft(s,base,at,quantity,r);
   amount.value=String(quantity);
   more.disabled=all.disabled=quantity>=max;
   less.disabled=quantity<=1;
   make.disabled=preview.status!=='能做';
   make.textContent='制作 '+(r.n*quantity)+' 份';
   costRows(preview);
   if(make.disabled){autoParts.hidden=false;autoParts.textContent=craftBlocker(preview,r);}
  }
  const switcher=element('div',null,'tc-quantity-control');
  if(max>1){switcher.append(less,amount,more,all);actions.append(switcher);}
  actions.append(make);detail.append(actions);change(1);
 }
 fill();
}
