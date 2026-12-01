// Each chain follows evidence on the ground and ends in a permanent change to the island.
export const projects=[
 {id:'west',name:'长风岛 · 失联的索道',start:'东岸旧值班房',reward:'修复两端货斗，开放往返索道。',
  sites:[
   ['吊运班次牌',-298,918,'mail','末班车走了下行线。中途卡住的货斗挂在西南石坡，有个带编号的断扣。'],
   ['坡脚的断扣',-630,941,'locker','断扣完好，麻丝却只在下风面磨穿。检修工改走北侧的山脊，在转角滑轮上画了白圈。'],
   ['山脊转角滑轮',-831,818,'wheel','轴芯还在。把这条回绳引回竖井上面的旧机架，东西两站就又能交接货物了。'],
   ['上站卷扬机',-1020,820,'bench','钩住两头的绳眼，空斗跨过了谷底。',{reinforced_rope:1,fixing_pin:2}]]},
 {id:'east',name:'雾岭岛 · 不见的泉水',start:'南岸潮尺东侧',reward:'打通山泉，两处泉口可以定期取水。',
  sites:[
   ['挑水人留下的陶碗',1087,1468,'water','碗沿的白垢来自山上。逆着脚下浅沟，在北面的分叉找被锯掉的树桩。'],
   ['堵水的树桩',1172,1201,'staff','树根下有旧涵管，管顶刻着双叶。翻过北边的小鞍部去找它的另一端。'],
   ['两片叶子的井盖',1156,965,'locker','井底有流水声，泄水孔塞满根须。北面的风哨水房有能升起拦栅的手柄。'],
   ['哨台引水栅',1238,786,'wheel','引水栅升起。水从旧涵管穿过山腹，重新流进南岸的饮槽。',{rope:1,carpentry_wood:2}]]},
 {id:'reef',name:'南礁岛 · 找回巡礁旗',start:'沈工修船棚南面',reward:'礁口升起返航旗，两个上岸口之间可沿标志通行。',
  sites:[
   ['巡礁人的帆布包',196,1874,'locker','旗杆丢在背风岸。包里那张小图，在西南沙滩边画了一只缺了船尾的船。'],
   ['断舷内的压舱石',-42,1995,'staff','石头底下压着旗面，可旗索还缠在东北方外礁拖缆的旧木桩上。'],
   ['退潮桩上的索头',203,1934,'staff','麻绳有两种结。活结那头拉起巡礁旗，死结那头系在沈工棚后的木座。'],
   ['修船棚回航旗座',209,1866,'vane','双旗转向开阔水道。沈工又在海湾认出了熟悉的归航记号。',{old_cloth:2,rope:1}]]},
 {id:'mangrove',name:'红树屿 · 搁浅的驳船',start:'盐叶岛西面的泥岸',reward:'驳船绞盘修好，货舱成了可以定期取用的补给点。',
  sites:[
   ['驳船货单',-640,-150,'mail','货单上写着盐场用的育苗袋和一捆旧帆。船尾的绞盘还能转，只是拖缆断在泥里。'],
   ['泥岸上的拖痕',-600,-190,'staff','拖痕从驳船一直延伸到红树根系中间。系缆桩上留着半截磨断的加固绳。'],
   ['断掉的拖缆',-612,-160,'locker','拖缆的断头缠在根系下。要把它引回绞盘，得用木材做一副导向滑架，再用一根简绳接上断头。'],
   ['修好驳船绞盘',-628,-146,'wheel','绞盘把船身拖离泥岸半尺，货舱门露了出来。里面的育苗袋还干燥，够盐场再育一季。',{carpentry_wood:2,rope:1}]]},
 {id:'pine',name:'松脊岛 · 吊桥与瞭望架',start:'松脊旧瞭望架',reward:'瞭望架修好，登架可以看清周围三百多米的海岸和航线。',
  sites:[
   ['吊桥的断板',1230,-690,'book','吊桥断了三块板。桥头的木牌写着：过桥的人要先校准瞭望架的准线，再往北看。'],
   ['瞭望架的准线',1200,-720,'staff','两条准线交在北面海湾的礁脊上。旧图把那里画成航道，其实水下一米就是礁。'],
   ['风口的旗索',1255,-670,'locker','旗索缠在滑轮上，索头系着一块旧布。把索理顺，再用两枚固定销加固架顶，瞭望架的旗就能转向风口。'],
   ['修好瞭望架',1190,-770,'bench','旗升起来了。从架上望出去，松脊的海蚀柱和北面的沉船湾一目了然。',{fixing_pin:2,old_cloth:2}]]},
];
export const surveySites=projects.flatMap(project=>project.sites.map(([name,x,z,kind,detail,cost],i)=>({
 id:'survey-'+project.id+'-'+i,name,x,z,kind,detail,chapter:-1,cost,project:project.id,stage:i,
 needs:i?[ 'survey-'+project.id+'-'+(i-1) ]:[],gift:i===3?{trip_food:2}:undefined
})));
export const restored=(s,id)=>s.has('survey-'+id+'-3');
export function fieldJournal(s){
 return projects.flatMap(project=>{
  const last=project.sites.findLastIndex((_,i)=>s.has('survey-'+project.id+'-'+i));
  if(last<0)return [];
  return [project.name+'　'+(last===3?project.reward:project.sites[last][4])];
 });
}

const aftermath={
 rescue:[
  ['救援船的回邮信袋',52,-74,'mail','大陆收到呼号后，仍把失事船登记成失踪。救援员要一份船身编号的拓印。去南礁沙滩，找半截船首外侧的铜铭牌。'],
  ['失事船铜牌拓印',-45,2001,'staff','拓纸上显出船籍和旧航次。领取物资的人也得能签收，在盐叶岛找阿棠核对名单。',{pigment:1,old_cloth:1}],
  ['盐工家属的回邮册',596,-13,'book','阿棠逐个核对了姓名，最后在老周的名字旁画了一朵盐花。把这封回邮带回白墙港。'],
  ['把回邮交上救援船',51,-74,'mail','船员把第一批平安信放进防水袋。救援船下次停泊时，除了运输补给，也会把家人的回信带回来。']
 ],
 stay:[
  ['港务员的换班铃',52,-74,'mail','所有岛都有光，却还没有给下一班人留信号表。先到西岭，把第一班的风向读数留下。'],
  ['西岭夜班签收簿',-1212,760,'book','西哨在交班簿上剪了两个缺口，分别表示逆风和低能见度。东岸要用同一套记号。'],
  ['雾岭换班旗',1251,777,'vane','把旗挂到记录鼓旁。东哨看见了西来的回光，两个灯站第一次自己完成了交接。',{old_cloth:1,rope:1}],
  ['初望屿的下一班守灯人',-8,473,'light','你把轮班册挂回灯台。下个黄昏，几座岛按自己的班次亮起了灯。']
 ]
};
export const epilogues=Object.entries(aftermath).flatMap(([ending,stops])=>stops.map(([name,x,z,kind,detail,cost],i)=>({
 id:'after-'+ending+'-'+i,ending,name,x,z,kind,detail,cost,chapter:-1,
 needs:i?['after-'+ending+'-'+(i-1)]:[],gift:i===3?{trip_food:3,boiled_water:3}:undefined
})));
