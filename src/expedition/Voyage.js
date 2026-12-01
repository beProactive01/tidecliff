import {apparatus,operationFor} from './FieldOperations.js';
import {story} from './Story.js';
import catalog from './Catalog.js';
import {route} from './Route.js';
export const names={...catalog.names,carpentry_wood:'木材',carpentry_flint:'燧石',old_cloth:'旧布',cut_stone:'石块',boiled_water:'饮用水',island_capture_tool:'渔网',trip_food:'干粮',air_kit:'补气包',depth_spool:"待校准的测深卷盘",sounding_lead:"测深铅绳",survey_crank:"方轴摇柄",stone_pick:"石镐",copper_ore:"孔雀石矿",iron_ore:"赤铁矿",zhou_letter:'阿棠的信',copper_key:'盐仓铜钥匙',gearbox:'主灯齿轮匣',seaweed:'海藻',signal_plate:'失事船信号片',meat:'猎物鲜肉',roast_meat:'烤肉',spoiled_food:'腐坏的食物',salt_lettuce:'盐生菜'};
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
export const recipeList=[...catalog.recipes,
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
   const old=catalog.notes[id]?.replace(/回车继续$/,'');
   if(!old)continue;
   const key=({chapter1:'harbor_lamp',stay:'ending',rescue:'ending'})[id]||id;
   if(this.known[key]===old)this.known[key]=newText;
   for(const j of this.journal)if(j.text===old)j.text=newText;
  }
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
  if(p.chapter>=0 && this.target?.id!==p.id&&p.surveyEarly){
   this.evidence??={};
   if(!this.evidence[p.id]){this.evidence[p.id]=p.detail;this.journal.push({title:'勘察 · '+p.name,text:p.detail});}
   return {recorded:true,text:p.detail+'　已记入日志。'};
  }
  if(p.chapter>=0 && this.target?.id!==p.id)return {text:'这里的设备尚未准备好。当前线索在「'+(this.target?.name||'航海日志')+'」。'};
  if(p.ending&&this.ending!==p.ending)return {text:'这艘船的值班记录还没有开始。'};
  if(p.ending&&p.needs.some(id=>!this.has(id)))return {text:'先读前一站的签收记录。'};
  if(p.project&&p.needs.some(id=>!this.has(id)))return {text:'先去日志里标出的上一站。'};
  if(p.needs?.some(id=>!this.has(id)))return {text:'还有现场线索要找。去看看附近的水站、雨尺、滤床，或漂瓶上的回信地址。'};
  if(p.id==='cut_route'&&!p.alternate&&!this.pieces.some(b=>b.id==='B25'&&Math.hypot(b.x+71,b.z+193)<5))
   return {text:'桥面已断。用九根漂木修好老桥，或沿东侧干渠绕到另一列木钉。'};
  if(p.tool&&!this.bag[p.tool])return {text:'需要带上'+names[p.tool]+'。'};
  if(p.camp&&!['B02','B04'].every(id=>this.pieces.some(b=>b.id===id)))return {text:'在港边采集，按 B 编绳、制火绒，再搭简易棚和火塘。'};
  if(!this.enough(p.cost))return {text:this.require(p.cost)};
  const op=operationFor(p);
  if(op&&!apparatus(this,op).ready)return {text:'先在现场校准设备。'};
  if(p.choices&&choice===undefined)return {question:p.question,choices:p.choices};
  if(p.choices&&(!Number.isInteger(choice)||choice<0||choice>=p.choices.length))return {text:'请选择一项。'};
  if(p.answer!==undefined && choice!==p.answer)return {text:'没对上。按 J 查看线索，再试一次。'};
  this.transfer(p.cost,-1);this.transfer(p.gift);
  let text=p.detail||p.name;
  if(p.id==='zhou'){this.zhou=choice===0?'letter':'struggle';text=choice===0?'老周看完信，把齿轮匣交给你。':'你拿到了齿轮匣。老周转身走了。';}
  if(p.id==='reef_survey'){
   delete this.chartDraft;
   text='已将旧航道改标为浅礁。新图上的深水线绕过了礁脊。';
  }
  if(p.id==='ending'){this.ending=choice===0?'rescue':'stay';text=story[this.ending];}
  if(['harbor_lamp','ridge_lamp','tang','shen','west_book','east_staff'].includes(p.id))this.checkpoint={x:p.x+1.25,z:p.z+1.25};
  this.known[p.id]=text;this.journal.push({title:p.name,text});this.tier=Math.max(this.tier,p.tier||0);
  const alternate={F01:'log',F08:'parts'}[p.id];
  if(alternate&&!this.has(alternate)){this.evidence??={};this.evidence[alternate]=text;}
  if(p.chapter>=0||alternate===this.target?.id&&alternate){
   if(alternate===this.target?.id)this.known[alternate]=text;
   this.step++;
   while(this.target&&(this.target.surveyEarly||this.target.id==='log')&&this.evidence?.[this.target.id]){
    const next=this.target;this.known[next.id]=this.evidence[next.id];this.tier=Math.max(this.tier,next.tier||0);this.step++;
   }
  }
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
  const gift=supplyGift(p,first);this.transfer(gift);
  if(gift.carpentry_wood&&this.bag.axe&&this.workTool('axe'))this.transfer({carpentry_wood:2});
  if(gift.wet_clay&&this.bag.shovel&&this.workTool('shovel'))this.transfer({wet_clay:1});
  if(gift.raw_water&&this.bag.waterskin)this.waterCharge=3;
  this.cool[p.id]=this.clock+(first?(p.regrow||2880):Math.max(p.regrow||0,1440));
  return '取得 '+format(gift)+'。'+(p.supply&&!first?'这里已被取过大半，':'')+this.resourceStatus(p)+'。';
 }
 strike(node){
  const tool=node.tool;
  if(!this.bag[tool])return '需要'+names[tool]+'，可在行囊里随身制作。';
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
  return node.action+'完成，取得 '+format(node.gift);
 }
 workTool(id){
  this.wear??={};if((this.wear[id]||0)>=16)return false;
  this.wear[id]=(this.wear[id]||0)+1;return true;
 }
 craft(r,at){
  if(r.tier>this.tier)return '需要 G'+r.tier+' 图纸。';
  if(r.at!=='hand'&&!at.includes(r.at))return '需要靠近'+stations[r.at]+'。';
  if(r.id==='R07'&&!this.bag.clay_bowl)return '先在火塘烧一只陶钵。';
  const {cost,out}=this.recipeFor(r);
  if(!this.enough(cost))return this.require(cost);
  if(this.lesson&&r.out==='rope')this.lesson.tied=true;
  if(this.lesson&&r.out==='axe')this.lesson.axe=true;
  this.transfer(cost,-1);if(this.wear?.[out]>=16)this.wear[out]=0;this.transfer({[out]:r.n});return '制成 '+format({[out]:r.n});
 }
 build(p,pose){
  if(!pose || pose.err || !Number.isFinite(pose.x+pose.y+pose.z+pose.yaw))return '选一处稳固的落点。';
  if(this.tier<p.tier)return '尚未解锁图纸。';
  if(!this.enough(p.cost))return this.require(p.cost);
  if(this.lesson&&p.id==='B01')this.lesson.camped=true;
  const obj={...pose,id:p.id,uid:++this.serial,stock:{}};this.transfer(p.cost,-1);this.pieces.push(obj);return obj;
 }
 relocate(b,pose){
  if(!this.pieces.includes(b)||b.locked||this.pieces.some(v=>v.support===b.uid))return '构件已锁定或承托着其他构件。';
  if(!pose||pose.err||![pose.x,pose.y,pose.z,pose.yaw].every(Number.isFinite))return '落点无效。';
  Object.assign(b,pose);return b;
 }
 remove(b){
  if(!this.pieces.includes(b)||b.locked)return '构件已经移除或锁定。';
  if(this.pieces.some(p=>p.support===b.uid))return '先拆上层构件。';
  if(b.drying)return '请先取下晾架上的食物。';
  if(Object.values(b.stock).some(n=>n>0))return '先取出存放的物品。';
  this.pieces=this.pieces.filter(p=>p.uid!==b.uid);
  const share=this.options?.calm ? .75 : .5;
  this.transfer(Object.fromEntries(Object.entries(pieces.find(p=>p.id===b.id).cost).map(([k,v])=>[k,Math.floor(v*share)])));return true;
 }
 use(k){
  if(!(this.bag[k]>0))return '背包里没有'+(names[k]||k)+'。';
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
