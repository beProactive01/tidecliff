import {shelfPatches} from './Shelf.js';

export const headlandSites=[
 ['canvas','树杈上的橙色风向袋',-21,507,'flag'],
 ['camp','测深队的雨布营地',-67,491,'bench'],
 ['drum','留在潮线的旧绞盘',-139,498,'drum'],
 ['door','被树根缠住的站门',-98,468.4,'wheel'],
 ['spool','仪器架上的测深卷盘',-106,456,'drum'],
 ['shaft','检修井底的绳梯',-90,448,'ladder'],
 ['hatch','西岬山坡的检修口',-83,444,'lid']
].map(([id,name,x,z,prop])=>({id:'headland-'+id,name,x,z,prop,kind:'headland',chapter:-1}));

export function headlandEncounter(g,p){
 const s=g.state,b=g.book;
 const note=(id,title,text)=>{
  if(s.has(id))return;
  s.known[id]=title;s.journal.push({title,text});
 };
 const tell=text=>{g.save();b.dialog(p.name,{text});};
 if(p.prop==='flag'){
  note(p.id,p.name,'褪色布条上印着测深队的三道杠。朝西穿过两棵带同样布条的树。');
  tell('跟着橙布往西走，就能找到帐篷。');return;
 }
 if(p.id==='headland-camp'){
  note(p.id,p.name,'旧海图只留下手绘剖面：营地往西是绞盘滩，向西北上山是测深站。两条路都能先走。');
  if(s.bag.depth_spool){
   s.transfer({depth_spool:-1,sounding_lead:1});
   note('headland-calibrated','西岬 · 测深铅绳','在雨布下重新标好绳结。到海上使用它，能测当地水深，辨认离你最近的一片礁带。');
   tell('测深绳修好了。游泳或坐船时，打开行囊就能测水深。');return;
  }
  tell(s.has('headland-calibrated')?'桌边的校准刻度已记进日志。':'去西边沙滩拿摇柄，再去西北山坡开站门。找到卷盘后带回这里。');return;
 }
 if(p.id==='headland-drum'){
  if(!s.has(p.id)){s.transfer({survey_crank:1});note(p.id,p.name,'从锈蚀的绞盘里抽出一柄方轴摇柄。轮轴和地下站门用的是同样的方孔。');}
  tell(s.has('headland-open')?'旧绞盘已经拆过。':'方轴摇柄已收入行囊。沿绑着双条橙布的坡道上山，找有方孔的站门。');return;
 }
 if(p.id==='headland-door'){
  if(s.has('headland-open')){tell('门已经敞开。进去后在岔道向西找仪器架，向东找检修井。');return;}
  const choices=['离开'];if(s.bag.survey_crank)choices.push('插入方轴摇柄');if(s.bag.axe)choices.push('用石斧斩开缠根');
  b.dialog(p.name,{question:'树根卡住了门。可以砍断树根，也可以用西滩的摇柄开门。',choices},i=>{
   if(!i){b.close();return;}
   const crank=choices[i]==='插入方轴摇柄';
   if(!crank&&(s.stamina<6||!s.workTool('axe'))){b.feedback('需要足够体力和能用的石斧。');return;}
   if(crank)s.transfer({survey_crank:-1});else s.stamina-=6;
   note('headland-open','西岬 · 进入测深站',crank?'用旧绞盘的摇柄提起闸门。':'斩断树根，从侧面把闸门推开。');
   g.art.update(0,s,g.app.player);g.art.streamNear(p.x,p.z);g.save();b.close();b.feedback('链条松开，西侧仪器室和东侧检修井露了出来。');
  });return;
 }
 if(!s.has('headland-open')&&p.id!=='headland-hatch'){tell('站门仍锁着。');return;}
 if(p.id==='headland-spool'){
  if(!s.has(p.id)){s.transfer({depth_spool:1});note(p.id,p.name,'深度刻度已经脱落，去雨布营地用桌沿的米尺校准。');}
  tell(s.has('headland-calibrated')?'仪器已修好。':'带卷盘回营地，用桌上的尺子修好它。');return;
 }
 const inside=p.id==='headland-shaft';
 if(!inside&&!s.has('headland-shortcut')){tell('井盖锁着，要从下面打开。');return;}
 const [x,z]=inside?[-83,444]:[-90,448];
 b.dialog(p.name,{question:inside?'头顶有微光。向上扳开井盖，绳梯能通到山坡背面。':'井盖已经打开，可以沿绳梯回到仪器室。',choices:['留在这里',inside?'攀梯到山坡':'下到检修井']},i=>{
  if(i){note('headland-shortcut','西岬 · 检修井捷径','从井内打开盖板。山坡检修口与地下测深站已可双向通行。');
   g.move(x,z,inside?1.7:Math.PI,inside?g.art.ground(x,z)+.15:g.app.terrainData.vaultFloors.headland+.10);g.save();}
  b.close();
 });
}

export function soundShelf(app){
 const p=app.player.position,level=app.cameraWaterHeight??0,depth=level-app.reef.floorHeightAt(p.x,p.z);
 if(depth<.8)return '铅锤落在岸上。到海里或船上再放绳。';
 let best=null,distance=160;
 for(const bank of shelfPatches(app.terrainData)){
  const d=Math.hypot(bank.x-p.x,bank.z-p.z);if(d<distance){best=bank;distance=d;}
 }
 const range='铅绳触底，水深约 '+depth.toFixed(1)+' 米。';
 if(!best)return range+'四周超出近岸测绘范围。';
 const bearing=['北','东北','东','东南','南','西南','西','西北'][Math.round(Math.atan2(best.x-p.x,p.z-best.z)*4/Math.PI+8)%8];
 return range+(distance<5?'脚下就是礁带。':bearing+'方约 '+Math.round(distance)+' 米是'+(best.depth<13?'浅水珊瑚园':best.depth<33?'礁坡':'深水海扇带')+'。');
}
