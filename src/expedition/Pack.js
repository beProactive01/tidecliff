import {names,recipeList,format} from './Voyage.js';
import {element,title,filters,showFilter,searchBox,detailBack,matchesQuery,compactPanel} from './Panels.js';
import {fieldList} from './FieldList.js';
import {weapons,equippedWeapon} from './Weapons.js';
import {fishTypes} from './ReefLife.js';

const art=(import.meta.env?.BASE_URL||'/')+'ui/fieldbook/';
export function fieldImage(file,alt='',className=''){
 const image=document.createElement('img');
 image.alt=alt;image.src=art+file+'.webp';image.className=className;image.draggable=false;
 return image;
}
export function itemImage(id){
 if(id==='salt_lettuce')id='seaweed';
 return fieldImage('items/'+(Object.hasOwn(names,id)||id==='fresh_fish'?id:'parcel'));
}
const provisions=new Set(['boiled_water','waterskin','water_soup','berries','salt_lettuce','roast_plant','roast_meat','fish_cooked','trip_food','food_kit']);
const equipment=new Set(['axe','shovel','stone_pick','stone_hammer','flippers','rope_kit','dive_bag','spear','steel_spear','crowbar','rod_item','island_capture_tool']);
const itemActions={boiled_water:'饮用',waterskin:'饮用',water_soup:'饮用',berries:'食用',salt_lettuce:'食用',roast_plant:'食用',roast_meat:'食用',fish_cooked:'食用',trip_food:'食用',food_kit:'打包',warm_cloth:'使用',air_kit:'补气',care_kit:'养护',lantern:'点亮',torch:'点亮',plant_bait:'挂饵',fish_bait:'挂饵',chart_pack:'标记',tide_note:'查潮汐',track_note:'查足迹',sounding_lead:'测深',survey_crank:'查看',depth_spool:'查看'};
const groups=['全部','补给','武器','工具','材料','渔获'];

const notes={
 boiled_water:'渴了就喝。饮水 +40。',
 waterskin:'在淡水点装满，路上慢慢喝。',
 berries:'直接吃就行。饱食 +15，饮水 +3。',
 trip_food:'出海时带上，能放得住。饱食 +40，饮水 +15。',
 food_kit:'配一份浆果，就能包成干粮。',
 air_kit:'潜水时用一次，补满氧气。',
 lantern:'点灯要树脂油。',
 torch:'点亮后能照一会儿路。',
 arrow:'射弓时自动从背包取箭。',
 axe:'带在身上就可以砍树。',
 shovel:'带着它，可以挖开埋住的东西。',
 flippers:'带在身上，下水就能游得快些。',
 crowbar:'用来撬开卡住的舱门和木箱。',
};
const fishName={needlefish:'鹤鱵',chromis:'蓝雀鲷',hogfish:'猪齿鱼',jack:'鲹鱼',redSnapper:'红笛鲷',mahi:'鲯鳅',tuna:'金枪鱼',barracuda:'梭鱼'};

export function renderPack(book){
 const g=book.game,s=g.state,fishState=g.app.game.state,onboard=['boat','deck'].includes(g.app.player.mode);
 const guide=g.opening;
 const items=[];
 for(const [id,count] of Object.entries(s.bag)){
  if(count<=0)continue;
  const weapon=weapons[id],held=weapon&&equippedWeapon(s)?.id===id;
  const action=weapon?(held?'收起':'装备'):id==='boat_kit'&&onboard?'修船':itemActions[id];
  const group=weapon||id==='arrow'?'武器':provisions.has(id)?'补给':action||equipment.has(id)||id==='boat_kit'?'工具':'材料';
  items.push({id,art:id,name:names[id]||id,group,held,qty:'×'+count,action,worn:(s.wear?.[id]||0)>=16});
 }
 for(const fish of fishState.inventory){
  const name=fishName[fish.species]||fieldList[fishTypes.indexOf(fish.species)]?.[1]||'鲜鱼';
  items.push({id:'catch-'+fish.id,art:'fresh_fish',name,group:'渔获',qty:fish.kg.toFixed(1)+' kg',action:'处理鱼',fish});
 }
 items.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
 const manager=element('section',null,'tc-manager tc-pack-manager');
 const meta=element('span',items.length+' 种东西','tc-manager-meta');
 const toolbar=element('div',null,'tc-manager-tools');
 const groupBar=filters(book,groups.map(id=>({id,label:id,count:id==='全部'?items.length:items.filter(item=>item.group===id).length})),id=>{
  book.packGroup=id;book.packExpanded=false;fill();
 });
 const search=searchBox('搜背包里的东西',book.packQuery,query=>{
  book.packQuery=query;book.packExpanded=false;fill();
 });
 toolbar.append(groupBar,search);
 const layout=element('div',null,'tc-manager-layout');
 const scroller=element('div',null,'tc-manager-list');
 const slots=element('div',null,'tc-pack-grid');
 const detail=element('section',null,'tc-manager-detail');
 scroller.append(slots);layout.append(scroller,detail);
 manager.append(title('背包',meta),toolbar);
 if(g.app.player.mode==='boat'&&g.art.ground(g.app.boatCtl.position.x,g.app.boatCtl.position.z)>-1.2)
  manager.append(book.btn('抛锚，把船拉回深水',()=>g.sea.haul()));
 manager.append(layout);book.body.append(manager);

 function use(item){
  if(item.fish){
   if(!fishState.inventory.some(f=>f.id===item.fish.id))return;
   const n=Math.max(1,Math.ceil(item.fish.kg));
   fishState.release(item.fish.id);s.transfer({fish_raw:n});
   g.save();book.open('行囊');book.feedback(format({fish_raw:n}));return;
  }
  const message=g.use(item.id);
  if(guide?.item===item.id&&g.opening?.item!==item.id)book.close();else book.open('行囊');
  book.feedback(message);
 }
 function select(item,inspect){
  book.packSelection=item?.id;book.packExpanded=!!inspect;
  layout.dataset.inspect=String(!!inspect);
  for(const btn of slots.children)if(btn.dataset.item)btn.setAttribute('aria-pressed',String(btn.dataset.item===item?.id));
  detail.replaceChildren();
  detail.append(detailBack(book,()=>{
   layout.dataset.inspect='false';book.packExpanded=false;
   slots.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }));
  if(!item){detail.append(element('p','选一件东西看详情。','tc-manager-empty'));return;}
  const lead=element('header',null,'tc-detail-lead');
  const label=element('div');
  label.append(element('h3',item.name),element('small',(item.held?'已装备 · ':'')+item.group+' · '+item.qty));
  lead.append(itemImage(item.art),label);detail.append(lead);
  const text=item.fish?'处理后可以拿来烤鱼、晒干粮或做鱼饵。整条鱼也能拿去卖。'
   :item.worn?'磨损了，用养护包修一下。':weapons[item.id]?.note||notes[item.id]||'';
  if(text)detail.append(element('p',text,'tc-detail-copy'));
  const weapon=weapons[item.id];
  if(weapon){
   const details=['伤害 '+weapon.damage,'距离 '+weapon.range+' 米','耐久 '+Math.max(0,weapon.wear-(s.wear?.[item.id]||0))+'/'+weapon.wear];
   if(weapon.ammo)details.push('剩箭 '+(s.bag[weapon.ammo]||0)+' 支');
   detail.append(element('p',details.join(' · '),'tc-detail-copy'));
  }
  if(item.action){
   const act=book.btn(item.action,()=>use(item));act.className='tc-primary';
   act.dataset.useItem=item.id;act.setAttribute('aria-label',item.action+' '+item.name);
   detail.append(act);
  }
  const recipes=recipeList.filter(r=>r.tier<=s.tier).map(r=>s.recipeFor(r)).filter(r=>r.cost[item.id]).slice(0,3);
  if(recipes.length){
   const uses=element('section',null,'tc-pack-uses');
   uses.append(element('h4','可以拿来做'));
   const links=element('div');
   for(const r of recipes)links.append(book.btn(names[r.out],()=>book.focusPlan('制作',r.id)));
   uses.append(links);detail.append(uses);
  }else if(!text&&!item.action)detail.append(element('p','放在背包里，做任务或制作时会用上。','tc-detail-copy'));
  if(inspect&&compactPanel())detail.querySelector('.tc-detail-back')?.focus({preventScroll:true});
 }
 function fill(){
  const group=book.packGroup||'全部';
  slots.replaceChildren();scroller.scrollTop=0;showFilter(groupBar,group);
  const visible=items.filter(item=>(group==='全部'||item.group===group)&&matchesQuery(book.packQuery||'',item.name,item.group));
  for(const item of visible){
   const slot=book.btn('',()=>select(item,true));slot.className='tc-pack-tile';slot.dataset.item=item.id;
   if(guide?.item===item.id)slot.classList.add('tc-guide-choice');
   slot.setAttribute('aria-label',item.name+' '+item.qty+(item.worn?' 需要养护':''));
   const img=itemImage(item.art);img.loading='lazy';
   slot.append(img,element('small',item.held?'已装备':item.qty,'tc-pack-qty'),element('strong',item.name));
   slots.append(slot);
  }
  if(!visible.length)slots.append(element('p',book.packQuery?'没找到。换个词试试。':group==='全部'?'背包还是空的。':'这里暂时没有东西。','tc-manager-empty'));
  select(visible.find(item=>item.id===book.packSelection)||visible[0],book.packExpanded&&visible.length>0);
 }
 if(guide?.item&&guide.item!==book.packGuide){book.packSelection=guide.item;book.packGroup='全部';book.packQuery='';search.value='';}
 book.packGuide=guide?.item;
 fill();
}
