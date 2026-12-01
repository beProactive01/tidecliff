import {names,recipeList} from './Voyage.js';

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
const groups=['全部','补给','工具','材料','渔获'];

function element(tag,cls,text){
 const el=document.createElement(tag);el.className=cls;
 if(text)el.textContent=text;return el;
}

export function renderPack(book){
 const g=book.game,s=g.state,fishState=g.app.game.state,onboard=['boat','deck'].includes(g.app.player.mode);
 const guide=g.opening;
 const items=[];
 for(const [id,count] of Object.entries(s.bag)){
  if(count<=0)continue;
  const action=id==='boat_kit'&&onboard?'修船':itemActions[id];
  const group=provisions.has(id)?'补给':action||equipment.has(id)||id==='boat_kit'?'工具':'材料';
  items.push({id,art:id,name:names[id]||id,group,qty:'×'+count,action,worn:(s.wear?.[id]||0)>=16});
 }
 for(const fish of fishState.inventory){
  items.push({id:'catch-'+fish.id,art:'fresh_fish',name:'鲜鱼',group:'渔获',qty:fish.kg.toFixed(1)+' kg',action:'处理',fish});
 }
 items.sort((a,b)=>groups.indexOf(a.group)-groups.indexOf(b.group));
 const pack=element('section','tc-pack');
 const heading=element('header','tc-pack-heading');heading.append(element('h2','','随身行囊'));
 const pockets=element('div','tc-pockets'),filters=element('div','tc-pack-filters');
 const scroller=element('div','tc-pack-scroll'),slots=element('div','tc-slots');
 const detail=element('div','tc-pack-detail');
 heading.append(filters);scroller.append(slots);pockets.append(heading,scroller,detail);pack.append(pockets);book.body.append(pack);
 if(g.app.player.mode==='boat'&&g.art.ground(g.app.boatCtl.position.x,g.app.boatCtl.position.z)>-1.2)
  heading.append(book.btn('抛锚退回深水',()=>g.sea.haul()));
 function use(item){
  if(item.fish){
   if(!fishState.inventory.some(f=>f.id===item.fish.id))return;
   fishState.release(item.fish.id);s.transfer({fish_raw:Math.max(1,Math.ceil(item.fish.kg))});
   g.save();book.open('行囊');return;
  }
  const message=g.use(item.id);
  if(guide?.item===item.id&&g.opening?.item!==item.id)book.close();else book.open('行囊');
  book.feedback(message);
 }
 function select(item){
  book.packSelection=item?.id;
  for(const button of slots.querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.item===item?.id));
  detail.replaceChildren();
  if(!item){detail.append(element('span','','行囊是空的'));return;}
  const label=element('div','tc-pack-description');label.append(element('strong','',item.name));
  const recipes=recipeList.filter(r=>r.tier<=s.tier).map(r=>s.recipeFor(r)).filter(r=>r.cost[item.id]).map(r=>names[r.out]||r.out);
  const note=item.fish?'处理成生鱼肉，可烤鱼、晒干粮或做鱼饵。整鱼可卖给白墙港鱼摊。':
   item.worn?'待养护':!item.action&&recipes.length?'可制作 '+recipes.slice(0,2).join('、'):'';
  if(note)label.append(element('small','',note));
  detail.append(itemImage(item.art),label,element('span','tc-pack-count',item.qty));
  if(item.action){
   const act=book.btn(item.action,()=>use(item));act.className='tc-pack-use';act.setAttribute('aria-label',item.action+' · '+item.name);detail.append(act);
  }
 }
 function fill(group){
  book.packGroup=group;slots.replaceChildren();scroller.scrollTop=0;
  for(const button of filters.children)button.setAttribute('aria-pressed',String(button.textContent===group));
  const visible=group==='全部'?items:items.filter(i=>i.group===group);
  for(const item of visible){
   const slot=book.btn('',()=>select(item));slot.className='tc-slot';slot.dataset.item=item.id;if(guide?.item===item.id)slot.classList.add('tc-guide-choice');
   slot.setAttribute('aria-label',item.name+' '+item.qty+(item.worn?' 待养护':''));
   const image=itemImage(item.art);image.loading='lazy';
   slot.append(image,element('span','tc-slot-count',item.qty),element('span','tc-slot-name',item.name));
   slots.append(slot);
  }
  for(let i=visible.length;i<18;i++){
   const pocket=element('span','tc-slot-empty');pocket.setAttribute('aria-hidden','true');slots.append(pocket);
  }
  select(visible.find(i=>i.id===book.packSelection)||visible[0]);
 }
 const available=groups.filter(group=>group==='全部'||items.some(i=>i.group===group));
 if(available.length>2)for(const group of available){
  const button=book.btn(group,()=>fill(group));filters.append(button);
 }
 if(guide?.item){book.packSelection=guide.item;fill('全部');}else fill(available.includes(book.packGroup)?book.packGroup:'全部');
}
