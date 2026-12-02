import {apparatus,operationFor} from './FieldOperations.js';
import {endingText,previousStory,reefSurveyText,story} from './Story.js';
import {refreshSavedJournal} from './SavedJournal.js';
import {weapons,weaponRecipes,equippedWeapon,selectWeapon} from './Weapons.js';
import catalog from './Catalog.js';
import {route} from './Route.js';
import {beginFirstFerry,firstFerryActive} from './FirstFerry.js';
export const names={...catalog.names,carpentry_wood:'木材',carpentry_flint:'燧石',old_cloth:'旧布',cut_stone:'石块',boiled_water:'饮用水',island_capture_tool:'渔网',trip_food:'干粮',air_kit:'补气包',depth_spool:"刻度掉了的测深绳",sounding_lead:"测深绳",survey_crank:"方头摇柄",stone_pick:"石镐",copper_ore:"孔雀石矿",iron_ore:"赤铁矿",zhou_letter:'阿棠的信',copper_key:'盐仓铜钥匙',gearbox:'主灯齿轮匣',seaweed:'海藻',signal_plate:'失事船信号片',meat:'猎物鲜肉',roast_meat:'烤肉',spoiled_food:'腐坏的食物',salt_lettuce:'盐生菜'};
Object.assign(names,{rope:'绳子',clay_bowl:'陶碗',raw_water:'没煮的水',flippers:'脚蹼',dive_bag:'潜水袋',warm_cloth:'保暖布',food_kit:'干粮袋',track_note:'足迹笔记',tide_note:'潮水笔记',boat_kit:'修船包'});
for(const weapon of Object.values(weapons))names[weapon.id]=weapon.name;
names.arrow='箭';
export const stations={hand:'随身',fire:'火塘',bench:'工具台',forge:'锻修台',optics:'光学台',stove:'煮灶',slip:'船架'};
export const format=items=>Object.entries(items||{}).map(([k,v])=>(names[k]||k)+' ×'+v).join('、');
const shoreBlueprints=new Set(['B03','B05','B07','B08']);
export const pieces=catalog.pieces.map(p=>shoreBlueprints.has(p.id)?{...p,tier:0}:p);
for(const [id,name,cost,tier,size,station] of [
 ['B02','简易棚',{driftwood:5,rope:2,old_cloth:1},0,[3,2.2,3]],['B04','火塘',{driftwood:3,carpentry_flint:4,tinder:1},0,[1.4,.4,1.4],'fire'],
 ['B09','工具台',{carpentry_wood:4,carpentry_flint:3,rope:2},2,[1.8,.95,1],'bench'],
 ['B21','锻修台',{cut_stone:4,mortar:3,fixing_pin:1},3,[1.8,1.1,1.1],'forge'],
 ['B24','船架',{bench_beam:3,bench_board:4,fixing_pin:2},3,[2.4,.8,4],'slip'],
 ['B25','沟桥',{driftwood:9},2,[1.6,.32,7]],['B26','绳锚',{rope_kit:1,cut_stone:2},3,[.4,1.3,.4]],
 ['B31','轻舟',{boat_kit:2,bench_board:4,reinforced_rope:1},4,[1.6,.7,4]],
 ['B34','信标光学台',{lens_glass:1,mortar:2,fixing_pin:1},5,[1.8,1,1],'optics'],
 ['B35','信标修复',{lens_mount:1,copper_block:1},5,[1.2,3,1.2]],
 ['B40','陷阱',{rope:1,plant_fiber:3,carpentry_wood:2},1,[.8,.5,.8]]]) pieces.push({id,name,cost,tier,size,station,rest:['ground']});
pieces.sort((a,b)=>a.id.localeCompare(b.id));
export const recipeList=[...catalog.recipes,...weaponRecipes,
 {id:'Z01',out:'copper_block',n:1,at:'forge',tier:3,cost:{copper_ore:2,driftwood:2}},
 {id:'Z02',out:'workshop_iron',n:2,at:'forge',tier:3,cost:{iron_ore:2,driftwood:2}},
 {id:'W16p',out:'stone_pick',n:1,at:'hand',tier:0,cost:{carpentry_flint:3,carpentry_wood:2,rope:1}}].sort((a,b)=>a.id.localeCompare(b.id));
const clamp=v=>Math.max(0,Math.min(100,v));
// Perishable stacks spoil one game day (raw) or two (cooked) after the stack first appears in the bag.
const perishable={fish_raw:1440,meat:1440,fish_cooked:2880,roast_meat:2880,salt_lettuce:1440};
// One tide cycle spans half a game day: high water at clock 0 and 720, low water at 360, a ±150 window around it.
export const TIDE_PERIOD=720,TIDE_WINDOW=150;
// A big supply pile yields its full load once; afterwards a third of each item (at least one) and a single flask of boiled water.
export const supplyGift=(p,first)=>{if(first||!p.supply)return p.gift;const gift={};for(const [k,n] of Object.entries(p.gift))gift[k]=k==='boiled_water'?1:Math.max(1,Math.round(n*.3));return gift;};
export class Voyage {
 constructor(saved={}){
  Object.assign(this,{v:1,step:0,tier:0,bag:{},known:{},seen:{},cool:{},pieces:[],clock:0,food:100,water:100,health:100,air:100,stamina:100,ending:'',journal:[],serial:0},saved);
  const oldEntries=new Set();
  for(const [key,value] of Object.entries(this.known)){
   if(key.startsWith('wild-'))oldEntries.add(value);
   if(/^(wild-|forest-|survey-boss-)/.test(key))delete this.known[key];
  }
  this.journal=this.journal.filter(j=>!oldEntries.has(j.title+'　'+j.text)
   &&!/^巡护手记 · /.test(j.title)&&j.title!=='林缘巡护簿'
   &&!['实测水深 ','浅礁、礁坡和深水礁壁的测深及鱼数已归档'].some(prefix=>j.text.startsWith(prefix)));
  delete this.observations;delete this.diveLog;
  // Older saves carry no found map: a pile already on cooldown has been harvested, and perishables start a fresh clock.
  this.found??={};for(const id of Object.keys(this.cool||{}))this.found[id]??=1;
  this.spoilAt??={};for(const k of Object.keys(perishable))if(this.bag?.[k]>0&&!(this.spoilAt[k]>this.clock))this.spoilAt[k]=this.clock+perishable[k];
  // Replace exact legacy passages in old saves, leaving choices and custom notes intact.
  for(const [id,newText] of Object.entries(story)){
   const old=[catalog.notes[id]?.replace(/回车继续$/,''),previousStory[id]].filter(Boolean);
   if(!old.length)continue;
   const key=({chapter1:'harbor_lamp',stay:'ending',rescue:'ending'})[id]||id;
   if(old.includes(this.known[key]))this.known[key]=newText;
   for(const j of this.journal)if(old.includes(j.text))j.text=newText;
  }
  refreshSavedJournal(this);
 }
 explored(x,z){return !!this.seen[Math.floor(x/20)+','+Math.floor(z/20)];}
 resourceStatus(p){
  if(this.harvest?.[p.id]?.spent)return '已采完';
  const remaining=(this.cool[p.id]||0)-this.clock;
  if(remaining>0){
   if(remaining<60)return Math.ceil(remaining)+' 秒后再来';
   const minutes=Math.ceil(remaining/60),days=minutes/24;
   return minutes+' 分钟后再来'+(Number.isInteger(days)?'（约 '+days+' 个游戏日）':'');
  }
  if(p.tide==='low'&&!this.lowTide())return '退潮时可采';
  if(p.tool&&!this.bag[p.tool])return '需要'+names[p.tool];
  return p.tool&&this.wear?.[p.tool]>=16?'需要养护'+names[p.tool]:'';
 }
 sourceFor(item,sites,player){
  let nearest=null,nearestReady=null,distance=Infinity,readyDistance=Infinity;
  for(const p of sites){
   if(!p.gift[item]||!this.explored(p.x,p.z)||this.harvest?.[p.id]?.spent)continue;
   const d=Math.hypot(p.x-player.x,p.z-player.z);
   if(d<distance){nearest=p;distance=d;}
   if(d<readyDistance&&!this.resourceStatus(p)){nearestReady=p;readyDistance=d;}
  }
  return nearestReady||nearest;
 }
 recipeFor(r){
  if(r.id==='R09'&&!this.bag.fish_raw&&this.bag.meat)return {...r,cost:{meat:1},out:'roast_meat'};
  if(r.id==='R14'&&this.bag.spoiled_food)return {...r,cost:{spoiled_food:1,salt:1}};
  return r;
 }
 get target(){return route[this.step];}
 has(id){return !!this.known[id];}
 enough(cost){return Object.entries(cost||{}).every(([k,v])=>(this.bag[k]||0)>=v);}
 transfer(items,sign=1){for(const [k,n] of Object.entries(items||{})){const before=this.bag[k]||0;this.bag[k]=before+sign*n;
  if(perishable[k]){this.spoilAt??={};if(sign>0&&before<=0)this.spoilAt[k]=this.clock+perishable[k];else if(!(this.bag[k]>0))delete this.spoilAt[k];}}}
 require(cost){return '还需 '+format(Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,Math.max(0,v-(this.bag[k]||0))]).filter(([,v])=>v)));}
 visit(p,choice){
  if(this.has(p.id))return {text:this.known[p.id]};
  if(p.id==='harbor'&&firstFerryActive(this))return {text:'渡船还没靠岸。可以捞箱子，也可以到高处摇铃。'};
  if(p.chapter>=0 && this.target?.id!==p.id&&p.surveyEarly){
   this.evidence??={};
   if(!this.evidence[p.id]){this.evidence[p.id]=p.detail;this.journal.push({title:p.name,text:p.detail});}
   return {recorded:true,text:p.detail+'\n先把这事记下来。'};
  }
  if(p.chapter>=0 && this.target?.id!==p.id)return {text:this.target?'这里先等等。接下来要做的是「'+this.target.name+'」。':'这里的事已经办完了。'};
  if(p.ending&&this.ending!==p.ending)return {text:'这艘船的值班记录还没有开始。'};
  if(p.ending&&p.needs.some(id=>!this.has(id)))return {text:'先去上一处看看。'};
  if(p.project&&p.needs.some(id=>!this.has(id)))return {text:'先去看上一处。位置记在任务里了。'};
  if(p.needs?.some(id=>!this.has(id)))return {text:'先去看看之前留下的线索。'};
  if(p.id==='cut_route'&&!p.alternate&&!this.pieces.some(b=>b.id==='B25'&&Math.hypot(b.x+71,b.z+193)<5))
   return {text:'桥断了。带九根漂木来修桥，或者沿东边的干水沟绕过去。'};
  if(p.tool&&!this.bag[p.tool])return {text:'需要带上'+names[p.tool]+'。'};
  if(p.camp&&!['B02','B04'].every(id=>this.pieces.some(b=>b.id===id)))return {text:'先在港边找材料，打开制作做绳子和火绒。然后盖个简易棚，再搭个火塘。'};
  if(p.id==='tang'&&!this.saltRescue)return {text:'盐场的人还没出来。先去找阿棠。'};
  if(!this.enough(p.cost))return {text:this.require(p.cost)};
  const op=operationFor(p);
  if(op&&!apparatus(this,op).ready)return {text:'先把这里的设备调好。'};
  if(p.choices&&choice===undefined)return {question:p.question,choices:p.choices};
  if(p.choices&&(!Number.isInteger(choice)||choice<0||choice>=p.choices.length))return {text:'请选择一项。'};
  if(p.answer!==undefined && choice!==p.answer)return {text:'没对上。去任务记录里看看刚才读到的字。'};
  this.transfer(p.cost,-1);this.transfer(p.gift);
  let text=p.detail||p.name;
  if(p.id==='slip'){
   this.borrowedBoat=choice===0;
   if(this.borrowedBoat){this.hull=55;text='你解开旧艇的缆绳。船在长栈桥尽头，跟着红灯往盐叶岛开。';}
   else text='船匠帮你把船支了起来。先把船底的梁装好。';
  }
  if(p.id==='launch')this.hull=100;
  if(p.id==='zhou'){
   this.zhou=choice===0?'letter':'struggle';
   text=choice===0?'老周看完信，把齿轮匣递给你。「本子我得留着，你把这几个名字抄走吧。」'
    :'齿轮匣拿到了。老周带着名单走了，你手里只剩船长记下的那些事。';
  }
  if(p.id==='reef_survey'){
   delete this.chartDraft;
   text=reefSurveyText;
  }
  if(p.id==='ending'){
   this.ending=choice===0?'rescue':'stay';text=endingText(this);
  }
  if(['harbor_lamp','ridge_lamp','tang','shen','west_book','east_staff'].includes(p.id))this.checkpoint={x:p.x+1.25,z:p.z+1.25};
  this.known[p.id]=text;this.journal.push({title:p.name,text});this.tier=Math.max(this.tier,p.tier||0);
  const alternate={F01:'log',F08:'parts'}[p.id];
  if(alternate&&!this.has(alternate)){this.evidence??={};this.evidence[alternate]=text;}
  if(p.chapter>=0||alternate===this.target?.id&&alternate){
   if(alternate===this.target?.id)this.known[alternate]=text;
   this.step++;
   if(p.id==='slip'&&this.borrowedBoat){
    // Preserve the route indices used by existing saves and unlock sailing.
    this.step=route.findIndex(site=>site.id==='launch')+1;
    this.known.launch=text;
   }
   while(this.target&&(this.target.surveyEarly||this.target.id==='log')&&this.evidence?.[this.target.id]){
    const next=this.target;this.known[next.id]=this.evidence[next.id];this.tier=Math.max(this.tier,next.tier||0);this.step++;
   }
  }
  if(p.id==='bell')beginFirstFerry(this);
  return {done:true,text:text+(p.gift?'　取得 '+format(p.gift):'')};
 }
 gather(p){
  if((this.cool[p.id]||0)>this.clock)return '此处已采过，'+this.resourceStatus(p)+'。';
  if(p.tide==='low'&&!this.lowTide())return '潮水还没退，这里要低潮前后两个半小时才能采。';
  if(this.lesson){
   if(p.gift.driftwood)this.lesson.gathered=true;
   if(p.gift.berries)this.lesson.picked=true;
  }
  this.found??={};const first=!this.found[p.id];this.found[p.id]=1;
  const gift={...supplyGift(p,first)};this.transfer(gift);
  if(gift.carpentry_wood&&this.bag.axe&&this.workTool('axe')){this.transfer({carpentry_wood:2});gift.carpentry_wood+=2;}
  if(gift.wet_clay&&this.bag.shovel&&this.workTool('shovel')){this.transfer({wet_clay:1});gift.wet_clay++;}
  if(gift.raw_water&&this.bag.waterskin)this.waterCharge=3;
  this.cool[p.id]=this.clock+(first?(p.regrow||2880):Math.max(p.regrow||0,1440));
  return '取得 '+format(gift);
 }
 strike(node){
  const tool=node.tool;
  if(!this.bag[tool])return '得有'+names[tool]+'。打开制作就能做。';
  this.harvest??={};
  const prior=this.harvest[node.id];
  if(prior?.spent)return '此处已经采尽。';
  if(this.stamina<4)return '体力不足，稍等片刻再动手。';
  if(!this.workTool(tool))return names[tool]+'需要养护，或重新制作一把。';
  this.stamina-=4;
  const hits=(prior?.hits||0)+1,spent=hits>=node.hits;
  this.harvest[node.id]={hits,spent};
  if(!spent)return node.action+'　'+hits+'/'+node.hits;
  this.transfer(node.gift);
  return format(node.gift);
 }
 workTool(id){
  this.wear??={};if((this.wear[id]||0)>=16)return false;
  this.wear[id]=(this.wear[id]||0)+1;
  if(weapons[id]&&this.wear[id]>=weapons[id].wear&&this.bag[id]>1){this.bag[id]--;this.wear[id]=0;}
  return true;
 }
 craft(r,at){
  if(r.tier>this.tier)return '需要 G'+r.tier+' 图纸。';
  if(r.at!=='hand'&&!at.includes(r.at))return '需要靠近'+stations[r.at]+'。';
  if(r.id==='R07'&&!this.bag.clay_bowl)return '先在火塘烧一只陶碗。';
  const {cost,out}=this.recipeFor(r);
  if(!this.enough(cost))return this.require(cost);
  if(this.lesson&&r.out==='rope')this.lesson.tied=true;
  if(this.lesson&&r.out==='axe')this.lesson.axe=true;
  const firstWeapon=weapons[out]&&this.weaponSlot===undefined&&!equippedWeapon(this);
  this.transfer(cost,-1);
  if(this.wear?.[out]>=16){
   if(weapons[out]&&this.bag[out]>0)this.bag[out]--;
   this.wear[out]=0;
  }
  this.transfer({[out]:r.n});
  if(firstWeapon)this.weaponSlot=out;
  return '制成 '+format({[out]:r.n});
 }
 build(p,pose){
  if(!pose || pose.err || !Number.isFinite(pose.x+pose.y+pose.z+pose.yaw))return '选一处稳固的落点。';
  if(this.tier<p.tier)return '尚未解锁图纸。';
  if(p.id==='tang'&&!this.saltRescue)return {text:'盐场的人还没出来。先去找阿棠。'};
  if(!this.enough(p.cost))return this.require(p.cost);
  if(this.lesson&&p.id==='B01')this.lesson.camped=true;
  const obj={...pose,id:p.id,uid:++this.serial,stock:{}};this.transfer(p.cost,-1);this.pieces.push(obj);return obj;
 }
 relocate(b,pose){
  if(!this.pieces.includes(b)||b.locked||this.pieces.some(v=>v.support===b.uid))return '这个已经锁住了，或上面还压着东西。';
  if(!pose||pose.err||![pose.x,pose.y,pose.z,pose.yaw].every(Number.isFinite))return '落点无效。';
  Object.assign(b,pose);return b;
 }
 remove(b){
  if(!this.pieces.includes(b)||b.locked)return '这个已经拆掉了，或还锁着。';
  if(this.pieces.some(p=>p.support===b.uid))return '先拆上面的东西。';
  if(b.drying)return '请先取下晾架上的食物。';
  if(Object.values(b.stock).some(n=>n>0))return '先取出存放的物品。';
  this.pieces=this.pieces.filter(p=>p.uid!==b.uid);
  const share=this.options?.calm ? .75 : .5;
  this.transfer(Object.fromEntries(Object.entries(pieces.find(p=>p.id===b.id).cost).map(([k,v])=>[k,Math.floor(v*share)])));return true;
 }
 use(k){
  if(!(this.bag[k]>0))return '背包里没有'+(names[k]||k)+'。';
  if(weapons[k]){selectWeapon(this,k);return '';}
  const fx={berries:[15,3],fish_cooked:[33,0],roast_meat:[36,0],roast_plant:[30,0],boiled_water:[0,40],water_soup:[8,35,5],trip_food:[40,15],warm_cloth:[0,0,20],air_kit:[0,0,0,100],salt_lettuce:[20,4]}[k];
  if(!fx)return '制作或做任务时会用到。';
  if(this.lesson&&k==='berries')this.lesson.ate=true;
  if(this.lesson&&k==='boiled_water')this.lesson.drank=true;
  this.bag[k]--;this.food=clamp(this.food+fx[0]);this.water=clamp(this.water+fx[1]);this.health=clamp(this.health+(fx[2]||0));this.air=clamp(this.air+(fx[3]||0));return '使用了'+names[k]+'。';
 }
 tick(dt,under,running){
  this.clock+=dt;const need=this.options?.calm ? .35 : 1;this.food=clamp(this.food-dt*.027*need);this.water=clamp(this.water-dt*.04*need);
  this.stamina=clamp(this.stamina+dt*(running?-2.2:4.3));
  this.air=clamp(this.air+dt*(under?-1.7:13));
  if(!this.air||!this.food||!this.water)this.health=clamp(this.health-dt*(this.air? .35:4));
  this.spoil();
 }
 // Perishable stacks turn into spoiled food once their clock passes; force spoils everything now. Returns the count.
 spoil(force){let n=0;for(const k of Object.keys(perishable)){const c=this.bag[k]||0;if(c>0&&(force||(this.spoilAt?.[k]??Infinity)<=this.clock)){n+=c;this.bag[k]=0;delete this.spoilAt?.[k];}}if(n)this.transfer({spoiled_food:n});return n;}
 // High water at clock 0, low water 360 later; the low window is ±TIDE_WINDOW around it.
 tide(){return Math.cos(this.clock*2*Math.PI/TIDE_PERIOD);}
 lowTide(){const phase=((this.clock%TIDE_PERIOD)+TIDE_PERIOD)%TIDE_PERIOD;return Math.abs(phase-TIDE_PERIOD/2)<=TIDE_WINDOW;}
 // Collapsing costs a night: wake at 07:18 (half a day at most in calm mode), soaked, tired and hungry, fresh food spoiled.
 lostNight(timeOfDay){const target=7.3*60,now=(((timeOfDay%24)+24)%24)*60;let skip=target-now;if(skip<=0)skip+=1440;if(this.options?.calm)skip=Math.min(skip,720);
  this.clock+=skip;this.wet=100;this.stamina=50;this.health=60;this.air=100;this.water=Math.max(25,this.water);this.food=Math.max(25,this.food);
  const spoiled=this.spoil(true);return {skip,timeOfDay:(((timeOfDay+skip/60)%24)+24)%24,spoiled};}
 // A baited trap catches overnight: arm it with a berry, empty it a game day later for the same yield as a hunt.
 armTrap(b){if(b.armed)return '陷阱已经放好饵了。';if(!(this.bag.berries>0))return '需要一颗浆果做饵。';this.bag.berries--;b.armed=this.clock+1440;return '陷阱已放饵，明天来看看。';}
 emptyTrap(b){if(!b.armed)return '陷阱还没放饵。';if(this.clock<b.armed)return '还不到时候，约 '+Math.ceil((b.armed-this.clock)/60)+' 分钟后再来。';b.armed=0;this.transfer({meat:2,old_cloth:1});return '收陷阱：取得 生肉 ×2、旧布 ×1。';}
 // The salt plot yields a crop a day after planting; spoiled food as fertiliser halves the wait.
 plantPlot(fertilise){if(this.plot&&this.clock<this.plot.at)return '菜畦还在长。';if(fertilise){if(!(this.bag.spoiled_food>0))return '没有腐坏的食物做肥料。';this.bag.spoiled_food--;}this.plot={at:this.clock+(fertilise?720:1440)};return '盐生菜种下了'+(fertilise?'，施了肥，半天就能收。':'，一天后可收。');}
 harvestPlot(){if(!this.plot)return '这里还没有菜畦。';if(this.clock<this.plot.at)return '盐生菜还在长，约 '+Math.ceil((this.plot.at-this.clock)/60)+' 分钟后成熟。';this.plot=null;this.transfer({salt_lettuce:2});return '收成 盐生菜 ×2。';}
 survey(x,z){
  const cx=Math.floor(x/20),cz=Math.floor(z/20);
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(i*i+j*j<=5)this.seen[(cx+i)+','+(cz+j)]=1;
 }
}
