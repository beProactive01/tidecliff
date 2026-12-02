// Each chain follows evidence on the ground and ends in a permanent change to the island.
export const projects=[
 {id:'west',name:'修好长风岛的索道',start:'东岸旧值班房',reward:'两边的索道都能用了，可以坐货斗过山谷。',
  sites:[
   ['索道的班次牌',-298,918,'mail','最后一个货斗卡在西南边的石坡上。坡下能找到带编号的断扣。'],
   ['坡脚的断扣',-630,941,'locker','扣子还好，是绳子磨断了。沿北边山脊走，找画着白圈的滑轮。'],
   ['画着白圈的滑轮',-831,818,'wheel','滑轮还能用。把这条绳拉回井口旁的机器，就能把两头接上。'],
   ['井口旁的绞盘',-1020,820,'bench','把两头的绳扣接上后，货斗顺利过了山谷。',{reinforced_rope:1,fixing_pin:2}]]},
 {id:'east',name:'找回雾岭岛的泉水',start:'南岸水位尺东边',reward:'山泉通了。以后可以到两边的水槽取水。',
  sites:[
   ['挑水人留下的陶碗',1087,1468,'water','碗上有一圈水垢。顺着水沟往山上走，在北边岔路找一个锯断的树桩。'],
   ['堵水的树桩',1172,1201,'staff','树根下有条旧水管，上面画了两片叶子。翻过北边的矮坡，找水管的另一头。'],
   ['两片叶子的井盖',1156,965,'locker','井底听得到流水，但排水口被树根堵住了。北边的水房有个手柄，可以提起挡水的栅栏。'],
   ['水房里的挡水栅栏',1238,786,'wheel','栅栏升起来了。水沿旧水管流回南岸的水槽。',{rope:1,carpentry_wood:2}]]},
 {id:'reef',name:'找回南礁岛的旗子',start:'沈工修船棚南面',reward:'旗子升起来了。沿旗子指的路线，可以在两边上岸。',
  sites:[
   ['修船棚旁的帆布包',196,1874,'locker','包里的小图在西南沙滩画了半截旧船。旗子可能落在那里。'],
   ['半截船里的石头',-42,1995,'staff','旗子压在石头下面。挂旗的绳子还缠在东北边礁石旁的旧木桩上。'],
   ['旧木桩上的绳子',203,1934,'staff','用能拉开的绳结挂旗，把另一头系在沈工棚后的木座上。'],
   ['修船棚后的旗杆',209,1866,'vane','两面旗在朝着深水的方向飘。沈工说，船回来时就知道从哪儿走了。',{old_cloth:2,rope:1}]]},
 {id:'mangrove',name:'红树屿上搁浅的船',start:'盐叶岛西面的泥岸',reward:'绞盘修好了。以后可以来船舱拿补给。',
  sites:[
   ['搁浅船上的货单',-640,-150,'mail','船上装着盐场的种苗和一捆旧帆。绞盘还能转，但拖船的绳断在泥里了。'],
   ['泥岸上的拖痕',-600,-190,'staff','顺着泥里的拖痕，能找到红树根边的木桩。上面还挂着半截加固绳。'],
   ['断掉的拖船绳',-612,-160,'locker','绳头卡在树根下面。用木头垫一下，再接一根绳，就能把它拉回绞盘。'],
   ['修好船尾的绞盘',-628,-146,'wheel','船拉出来一点，舱门能打开了。种苗没泡湿，够盐场再种一季。',{carpentry_wood:2,rope:1}]]},
 {id:'pine',name:'修好松脊岛的瞭望架',start:'松脊旧瞭望架',reward:'瞭望架修好了。爬上去可以把附近的海岸和航道记进海图。',
  sites:[
   ['吊桥的断板',1230,-690,'book','吊桥断了三块板。桥头的牌子说，先把瞭望架上的两根线对齐，然后朝北看。'],
   ['瞭望架上的两根线',1200,-720,'staff','两根线都指向北边海湾。旧图说船能从这里过，其实水下一米就是礁石。'],
   ['风口的挂旗绳',1255,-670,'locker','挂旗的绳缠住了。把它理顺，再用两个固定销把架顶固定好，旗子就能转过去。'],
   ['修好瞭望架',1190,-770,'bench','旗升起来了。站在架上能看到松脊岛外的石柱，还有北边的沉船湾。',{fixing_pin:2,old_cloth:2}]]},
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
  ['救援船捎来的信',52,-74,'mail','大陆收到了求救信号，但旧船还是记作失踪。救援的人要核对船号。去南礁沙滩找半截船头，编号刻在外面的铜牌上。'],
  ['抄下沉船的编号',-45,2001,'staff','编号抄好了。去盐叶岛找阿棠，让她核对领补给的人。',{pigment:1,old_cloth:1}],
  ['盐叶岛上的名单',596,-13,'book','阿棠把名字一个个核对过了。把她写好的回信带回白墙港。'],
  ['把回信交给救援船',51,-74,'mail','船员收下了报平安的信。下次来送补给时，也会带回家人的信。']
 ],
 stay:[
  ['港口的换班铃',52,-74,'mail','各岛的灯都亮了，还得写个值班表。先到西岭，把风往哪边吹记下来。'],
  ['西岭的值班本',-1212,760,'book','本子上有两个记号，一个是顶风，一个是雾大。东岸也要用这两个记号。'],
  ['雾岭换班旗',1251,777,'vane','把旗挂到钟旁边。东边看见西边闪灯，两边顺利交了班。',{old_cloth:1,rope:1}],
  ['给初望屿留一份值班表',-8,473,'light','你把值班表挂在灯旁。第二天傍晚，几个岛都按表点了灯。']
 ]
};
export const epilogues=Object.entries(aftermath).flatMap(([ending,stops])=>stops.map(([name,x,z,kind,detail,cost],i)=>({
 id:'after-'+ending+'-'+i,ending,name,x,z,kind,detail,cost,chapter:-1,
 needs:i?['after-'+ending+'-'+(i-1)]:[],gift:i===3?{trip_food:3,boiled_water:3}:undefined
})));
