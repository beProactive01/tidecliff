// State is stored on the voyage so that an unfinished repair can be resumed at the site.
const jobs = {
 salt_aid: {
  title:'盐田的水闸', labels:['靠海的闸','后面水沟的闸','田埂的闸'], units:[['关','半开','全开'],['关','半开','全开'],['关','半开','全开']],
  initial:[2,0,0], target:[0,2,1],
  clue:'找排水沟边第四块木牌，也可以看闸边的旧牌和水痕。每调一个闸，看看水往哪儿流。',
  manual:'关掉靠海的闸，后面水沟的闸开到底，田埂的闸开一半。',
  meter:([sea,bypass,field])=>sea?'海水还在往里灌。':bypass<2?'水还没流过挡板。':field===0?'清水到了闸前，田里还没水。':field===2?'水已经漫过第二道线。':'水到第一道线了，三条小沟都有水。'
 },
 barge: {
  title:'搁浅船上的绞盘',labels:['止回扣','吊绳','绞盘'],units:[['松开','扣好','卡住'],['没挂','挂好','挂歪了'],['松开','收了一半','收紧']],
  initial:[0,0,0],target:[1,1,2],
  clue:'先看看卷筒会不会往回转，再看吊绳拉没拉紧。',
  manual:'扣好止回扣，把吊绳挂好，再把绞盘收紧。',
  meter:([pawl,line,drum])=>pawl!==1?'绞盘会往回转。':line!==1?'吊绳还没挂好。':drum!==2?'吊绳还没拉紧。':'货箱拉出水面了。'
 },
 pump: {
  title:'黑岬机房的水泵',labels:['下面的阀门','上面的阀门','水泵'],units:[['关','半开','全开'],['关','半开','全开'],['停','慢转','快转']],
  initial:[0,2,0],target:[2,0,1],
  clue:'水积在楼梯下面。调泵时看看玻璃窗冒不冒泡，指针稳不稳。',
  manual:'下面的阀门全开，上面的阀门关上，水泵调到慢转。',
  meter:([low,high,wheel])=>high?'上面的管子漏气，窗里全是气泡。':low<2?'水没抽下去，楼梯还泡在水里。':wheel===2?'转得太快了，管子漏水。':wheel===0?'水进了管子，水泵还没转。':'压力稳了，楼下的水正在往外排。'
 },
 west_vane:{
  title:'西岭的风向标',labels:['朝北的那面','旗子'],units:[['一道槽','两道槽','三道槽'],['一道缝','两道缝','三道缝']],initial:[0,0],target:[2,1],
  clue:'交班本写了哪一面朝北。旗子的影子得照到前面的台阶上。',
  manual:'把三道槽的一面朝北，选两道缝的旗。',
  meter:([wing,flag])=>wing!==2?'朝北的那一面还不对。':flag!==1?'方向对了，旗子的影子还没落到台阶上。':'旗子的影子落在台阶上了。'
 },
 east_drum:{
  title:'雾岭岛的钟',labels:['尺子高度','钟响间隔'],units:[['低','中','高'],['短','中','长']],initial:[2,0],target:[0,2],
  clue:'把尺子调到那圈贝壳的高度。试着敲钟，听第二声能不能完整响出来。',
  manual:'把尺子调到最低，钟响间隔调到最长。',
  meter:([height,delay])=>height?'尺子还太高，底下碰不到水。':delay!==2?'尺子的高度对了，但第二声钟没响完整。':'两声钟都响完整了。'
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
  const confirm=book.btn('试一下',()=>game.interact(site,site.answer,true));
  const refresh=()=>{
   buttons.forEach((button,i)=>button.textContent=job.labels[i]+'　'+job.units[i][job.values[i]]);
   reading.textContent=job.meter(job.values);
   confirm.disabled=!apparatus(state,key).ready;
  };
  refresh();body.append(...buttons,reading,confirm);
  const help=document.createElement('details'),summary=document.createElement('summary'),steps=document.createElement('p');
  summary.textContent='怎么调';steps.textContent=job.manual;help.append(summary,steps);body.append(help);
 });
}
