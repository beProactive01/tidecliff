// State is stored on the voyage so that an unfinished repair can be resumed at the site.
const jobs = {
 salt_aid: {
  title:'第三号盐闸', labels:['海口闸','旁通闸','田埂闸'], units:['合','半开','全开'],
  initial:[2,0,0], target:[0,2,1],
  clue:'在盐场看排水沟的第四块木牌，或找闸口的旧牌和田埂水痕。转动拨杆后，读进水口和田埂的水情。',
  manual:'关上海口闸，开足旁通闸，田埂闸开一半。',
  meter:([sea,bypass,field])=>sea?'进水口仍有咸水倒灌。':bypass<2?'旁通槽的水没越过木堰。':field===0?'清水已经到闸前，下游仍干。':field===2?'水越过了第二道刻线。':'第一道刻线湿了，水正沿三条支沟分流。'
 },
 barge: {
  title:'搁浅驳船的绞车',labels:['棘爪','吊索','收缆鼓'],units:['松开','挂接','受力'],
  initial:[0,0,0],target:[1,1,2],
  clue:'看看鼓轴会不会回转、吊环有没有吃力。每扣住一处，再试下一道。',
  manual:'挂好棘爪和吊索，再收紧缆鼓。',
  meter:([pawl,line,drum])=>pawl!==1?'鼓轴沿旧刻痕倒转。':line!==1?'货箱两边的吊环仍是空的。':drum!==2?'吊索还悬垂在水里。':'淤泥松动，货箱已经离开水面。'
 },
 pump: {
  title:'黑岬双缸泵',labels:['低位吸口','高位吸口','排水轮'],units:['闭','试转','开足'],
  initial:[0,2,0],target:[2,0,1],
  clue:'积水在下阶。留意高管观察窗的气泡和压力针。',
  manual:'开足低位吸口，关上高位吸口，再试转排水轮。',
  meter:([low,high,wheel])=>high?'高管漏气，玻璃窗内全是气泡。':low<2?'底舱的回水淹住了下阶。':wheel===2?'压力针顶住止挡，接缝渗水。':wheel===0?'入口已充水，叶轮停着。':'压力针稳定，两缸交替排水。'
 },
 west_vane:{
  title:'西岭风向标',labels:['尾翼卡槽','信号旗'],units:['一道','两道','三道'],initial:[0,0],target:[2,1],
  clue:'交班簿记录了朝北的刻槽。旗影要能横过前方的石阶。',
  manual:'把三道槽的一面朝北，选两道缝的旗。',
  meter:([wing,flag])=>wing!==2?'尾翼偏在北刻左侧。':flag!==1?'翼梢已经向北，旗影还压在台外。':'旗影横过石阶，可以锁销。'
 },
 east_drum:{
  title:'雾钟记录鼓',labels:['贝壳标尺','棘轮延时'],units:['低格','中格','高格'],initial:[2,0],target:[0,2],
  clue:'照潮尺的贝壳带调高度。完整的第二声回音会在纸带上打出第二个孔。',
  manual:'标尺调到低格，棘轮调到第三齿。',
  meter:([height,delay])=>height?'海水触不到底排探针。':delay!==2?'底针已湿，第二声回音被棘轮截断。':'第二声回音完整，纸带的两道孔已对齐。'
 }
};
export function operationFor(site){return site.alternate&&site.id==='salt_aid'?'barge':jobs[site.id]?site.id:null;}
export function apparatus(state,key) {
 const job=jobs[key];if(!job)return null;
 state.settingsAtSite??={};
 const stored=state.settingsAtSite[key];
 if(!Array.isArray(stored)||stored.length!==job.labels.length||!stored.every(i=>Number.isInteger(i)&&i>=0&&i<3))
  state.settingsAtSite[key]=[...job.initial];
 const values=state.settingsAtSite[key];
 return {...job,values,reading:job.meter(values),ready:values.every((n,i)=>n===job.target[i])};
}
export function turnDial(state,key,index){
 const job=apparatus(state,key);
 if(job&&Number.isInteger(index)&&index>=0&&index<job.values.length)job.values[index]=(job.values[index]+1)%3;
}
export function saltWaterLevel(state){
 if(state.has('salt_aid'))return .09;
 const [sea,bypass,field]=state.settingsAtSite?.salt_aid||jobs.salt_aid.initial;
 if(sea)return field>0?.02:-.07;
 return bypass<2||field===0?-.10:field===1?.09:.18;
}
export function operate(game,site,key){
 const state=game.state,book=game.book,job=apparatus(state,key);
 book.open('设备',body=>{
  const write=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;body.append(e);};
  write('h2',job.title);write('p',job.clue);
  const reading=document.createElement('p');reading.setAttribute('role','status');
  const buttons=job.labels.map((label,i)=>book.btn('',()=>{
   turnDial(state,key,i);game.art.coastalUpdate(state);game.save();refresh();
  }));
  const refresh=()=>{
   buttons.forEach((button,i)=>button.textContent=job.labels[i]+'　'+job.units[job.values[i]]);
   reading.textContent=job.meter(job.values);
  };
  refresh();body.append(...buttons,reading);
  body.append(book.btn('锁定并试机',()=>{
   if(!apparatus(state,key).ready){book.feedback(job.meter(job.values));return;}
   game.interact(site,site.answer,true);
  }));
  const help=document.createElement('details'),summary=document.createElement('summary'),steps=document.createElement('p');
  summary.textContent='查看操作提示';steps.textContent=job.manual;help.append(summary,steps);body.append(help);
 });
}
