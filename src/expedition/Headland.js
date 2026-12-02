import {shelfPatches} from './Shelf.js';

export const headlandSites=[
 ['canvas','树杈上的橙布',-21,507,'flag','往西还有两棵树也绑着橙布。顺着它们走能到帐篷。'],
 ['camp','西边的雨布帐篷',-67,491,'bench','旧图上画了两条路。往西去沙滩上的绞盘，往西北上山去测深站。'],
 ['drum','沙滩上的旧绞盘',-139,498,'drum','旧绞盘上有个方头摇柄，正好能插进测深站门上的方孔。'],
 ['door','被树根卡住的门',-98,468.4,'wheel'],
 ['spool','架子上的测深绳',-106,456,'drum','绳上的刻度掉了。带回帐篷，用桌上的尺子重新标一下。'],
 ['shaft','井底的绳梯',-90,448,'ladder'],
 ['hatch','西岬山坡上的井盖',-83,444,'lid']
].map(([id,name,x,z,prop,detail])=>({id:'headland-'+id,name,x,z,prop,detail,kind:'headland',chapter:-1}));

export const headlandJournal={
 'headland-calibrated':{title:'修好测深绳',text:'测深绳已经标好了。游泳或坐船时可以用它量水深，找附近的礁石。'},
 'headland-open':{title:'进了西岬测深站',crank:'用旧绞盘的摇柄提起闸门。',axe:'砍断树根，从侧面推开了门。'},
 'headland-shortcut':{title:'西岬山坡上的近路',text:'从井里把盖子推开了。以后可以从山坡直接爬到测深站。'},
};

export function headlandEncounter(g,p){
 const s=g.state,b=g.book;
 const note=(id,title,text)=>{
  if(s.has(id))return;
  s.known[id]=title;s.journal.push({title,text});
 };
 const tell=text=>{g.save();b.dialog(p.name,{text});};
 if(p.prop==='flag'){
  note(p.id,p.name,p.detail);
  tell('跟着橙布往西走，就能找到帐篷。');return;
 }
 if(p.id==='headland-camp'){
  note(p.id,p.name,p.detail);
  if(s.bag.depth_spool){
   s.transfer({depth_spool:-1,sounding_lead:1});
   const {title,text}=headlandJournal['headland-calibrated'];
   note('headland-calibrated',title,text);
   tell('测深绳修好了。游泳或坐船时，打开行囊就能测水深。');return;
  }
  tell(s.has('headland-calibrated')?'测深绳已经修好了。':'去西边沙滩拿摇柄，再去西北山坡开站门。找到卷盘后带回这里。');return;
 }
 if(p.id==='headland-drum'){
  if(!s.has(p.id)){s.transfer({survey_crank:1});note(p.id,p.name,p.detail);}
  tell(s.has('headland-open')?'旧绞盘已经拆过。':'拿到了摇柄。沿绑了两条橙布的坡道上山，找带方孔的门。');return;
 }
 if(p.id==='headland-door'){
  if(s.has('headland-open')){tell('门已经敞开。进门后往西是仪器架，往东是井。');return;}
  const choices=['离开'];if(s.bag.survey_crank)choices.push('用摇柄开门');if(s.bag.axe)choices.push('用石斧砍断树根');
  b.dialog(p.name,{question:'树根卡住了门。可以砍断树根，也可以用西滩的摇柄开门。',choices},i=>{
   if(!i){b.close();return;}
   const crank=choices[i]==='用摇柄开门';
   if(!crank&&(s.stamina<6||!s.workTool('axe'))){b.feedback('需要足够体力和能用的石斧。');return;}
   if(crank)s.transfer({survey_crank:-1});else s.stamina-=6;
   const entry=headlandJournal['headland-open'];
   note('headland-open',entry.title,crank?entry.crank:entry.axe);
   g.art.update(0,s,g.app.player);g.art.streamNear(p.x,p.z);g.save();b.close();
  });return;
 }
 if(!s.has('headland-open')&&p.id!=='headland-hatch'){tell('站门仍锁着。');return;}
 if(p.id==='headland-spool'){
  if(!s.has(p.id)){s.transfer({depth_spool:1});note(p.id,p.name,p.detail);}
  tell(s.has('headland-calibrated')?'仪器已修好。':'带卷盘回营地，用桌上的尺子修好它。');return;
 }
 const inside=p.id==='headland-shaft';
 if(!inside&&!s.has('headland-shortcut')){tell('井盖锁着，要从下面打开。');return;}
 const [x,z]=inside?[-83,444]:[-90,448];
 b.dialog(p.name,{question:inside?'头顶有微光。向上扳开井盖，绳梯能通到山坡背面。':'井盖已经打开，可以沿绳梯回到仪器室。',choices:['留在这里',inside?'攀梯到山坡':'下到检修井']},i=>{
  if(i){const {title,text}=headlandJournal['headland-shortcut'];note('headland-shortcut',title,text);
   g.move(x,z,inside?1.7:Math.PI,inside?g.art.ground(x,z)+.15:g.app.terrainData.vaultFloors.headland+.10);g.save();}
  b.close();
 });
}

export function soundShelf(app){
 const p=app.player.position,level=app.cameraWaterHeight??0,depth=level-app.reef.floorHeightAt(p.x,p.z);
 if(depth<.8)return '这里是岸上。下水或上船以后再放绳。';
 let best=null,distance=160;
 for(const bank of shelfPatches(app.terrainData)){
  const d=Math.hypot(bank.x-p.x,bank.z-p.z);if(d<distance){best=bank;distance=d;}
 }
 const range='水深约 '+depth.toFixed(1)+' 米。';
 if(!best)return range+'附近没测到礁石。';
 const bearing=['北','东北','东','东南','南','西南','西','西北'][Math.round(Math.atan2(best.x-p.x,p.z-best.z)*4/Math.PI+8)%8];
 return range+(distance<5?'脚下就是礁带。':bearing+'方约 '+Math.round(distance)+' 米是'+(best.depth<13?'浅水珊瑚园':best.depth<33?'礁坡':'深水海扇带')+'。');
}
