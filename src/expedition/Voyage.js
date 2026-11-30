import {apparatus,operationFor} from './FieldOperations.js';
import {story} from './Story.js';
import catalog from './Catalog.js';
import {route} from './Route.js';
export const names={...catalog.names,carpentry_wood:'木材',carpentry_flint:'燧石',old_cloth:'旧布',cut_stone:'石块',boiled_water:'饮用水',island_capture_tool:'渔网',trip_food:'干粮',air_kit:'补气包',depth_spool:"待校准的测深卷盘",sounding_lead:"测深铅绳",survey_crank:"方轴摇柄",stone_pick:"石镐",copper_ore:"孔雀石矿",iron_ore:"赤铁矿",zhou_letter:'阿棠的信',copper_key:'盐仓铜钥匙',gearbox:'主灯齿轮匣',seaweed:'海藻',signal_plate:'失事船信号片',meat:'猎物鲜肉',roast_meat:'烤肉'};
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
 ['B35','信标修复',{lens_mount:1,copper_block:1},5,[1.2,3,1.2]]]) pieces.push({id,name,cost,tier,size,station,rest:['ground']});
pieces.sort((a,b)=>a.id.localeCompare(b.id));
export const recipeList=[...catalog.recipes,
 {id:'Z01',out:'copper_block',n:1,at:'forge',tier:3,cost:{copper_ore:2,driftwood:2}},
 {id:'Z02',out:'workshop_iron',n:2,at:'forge',tier:3,cost:{iron_ore:2,driftwood:2}},
 {id:'W16p',out:'stone_pick',n:1,at:'hand',tier:0,cost:{carpentry_flint:3,carpentry_wood:2,rope:1}}].sort((a,b)=>a.id.localeCompare(b.id));
const clamp=v=>Math.max(0,Math.min(100,v));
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
  if(remaining>0)return Math.ceil(remaining/60)+' 分钟后再来';
  return p.tool&&!this.bag[p.tool]?'需要'+names[p.tool]:'';
 }
 get target(){return route[this.step];}
 has(id){return !!this.known[id];}
 enough(cost){return Object.entries(cost||{}).every(([k,v])=>(this.bag[k]||0)>=v);}
 transfer(items,sign=1){for(const [k,n] of Object.entries(items||{}))this.bag[k]=(this.bag[k]||0)+sign*n;}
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
  if((this.cool[p.id]||0)>this.clock)return '此处已采过，约 '+Math.ceil((this.cool[p.id]-this.clock)/60)+' 分钟后恢复。';
  if(this.lesson){
   if(p.gift.driftwood)this.lesson.gathered=true;
   if(p.gift.berries)this.lesson.picked=true;
  }
  this.transfer(p.gift);if(p.gift.carpentry_wood&&this.bag.axe&&this.workTool('axe'))this.transfer({carpentry_wood:2});
  if(p.gift.wet_clay&&this.bag.shovel&&this.workTool('shovel'))this.transfer({wet_clay:1});
  if(p.gift.raw_water&&this.bag.waterskin)this.waterCharge=3;this.cool[p.id]=this.clock+(p.regrow||2880);return '取得 '+format(p.gift);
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
  const cost=r.id==='R09'&&!this.bag.fish_raw&&this.bag.meat?{meat:1}:r.cost;
  if(!this.enough(cost))return this.require(cost);
  if(this.lesson&&r.out==='rope')this.lesson.tied=true;
  if(this.lesson&&r.out==='axe')this.lesson.axe=true;
  this.transfer(cost,-1);if(this.wear?.[r.out]>=16)this.wear[r.out]=0;const product=cost.meat?'roast_meat':r.out;this.transfer({[product]:r.n});return '制成 '+format({[product]:r.n});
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
  const fx={berries:[15,3],fish_cooked:[33,0],roast_meat:[36,0],roast_plant:[30,0],boiled_water:[0,40],water_soup:[8,35,5],trip_food:[40,15],warm_cloth:[0,0,20],air_kit:[0,0,0,100]}[k];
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
 }
 survey(x,z){
  const cx=Math.floor(x/20),cz=Math.floor(z/20);
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)if(i*i+j*j<=5)this.seen[(cx+i)+','+(cz+j)]=1;
 }
}
