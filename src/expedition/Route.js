import {headlandSites} from './Headland.js';
import {story} from './Story.js';
import catalog from './Catalog.js';
import {islands} from './Archipelago.js';
export const chapters=['初望屿','白墙港','山上的维修棚','盐叶岛','水下信号站','南礁沉船','黑岬机房','两边的信号','回到灯塔'];
export const firstPier={x:-10,z:541,width:1.7,length:18,top:1.265};
const points=[];
function site(id,name,x,z,chapter,kind,detail,options={}){
 const p={id,name,x,z,chapter,kind,detail:detail||story[id]||catalog.notes[id],...options};points.push(p);return p;
}
const quiz=(question,choices,answer)=>({question,choices,answer});
site('wreck','去木屋取信',1,525,0,'mail',null,{gift:{boiled_water:2,berries:3}});
site('staff','去东北岸看看水位',30,454,0,'staff');
site('bell','打开南岸栈桥的信号灯',-14,520,0,'light',null);
site('harbor','开渡船去白墙港',firstPier.x,firstPier.z+firstPier.length/2-.18,0,'ferry','船靠岸了。码头的人收下邮袋，说阿棠来过。西边栈桥上还有一本搭棚的笔记。',{y:firstPier.top});
site('log','找搭棚笔记',53,-73,1,'mail','搭棚时把门背对海风。老柏树下有回港的地图。林道上有野猪，遇到就绕到岩石后面。',{tier:1});
site('wreckage','翻翻岸边的船货',35,-57,1,'locker','这堆是渔具。旁边那袋是撞礁那条拖船上的，底下压着一块信号片。',{gift:{signal_plate:1}});
site('camp','搭棚，生火',42,-77,1,'camp','棚子搭好了，火也生起来了。以后可以回这里休息。',{camp:true});
site('cave','去老柏树下找地图',-96,-177,1,'book','石壁上刻着两条回港的路：一条经过泉眼，一条翻过山脊。');
site('harbor_lamp','修好港口的灯',48,-69,1,'light',story.chapter1,{tier:2});
site('parts','找维修清单',23,-154,2,'book');
site('cut_route','修好断桥，或绕路上山',-66,-198,2,'book','修好桥能直接过去。也可以顺着东边那条干水沟绕上山。',{alternative:{name:'东边的绕路',x:-53,z:-202}});
site('theo','去山上找提欧',-85,-215,2,'bench');
site('ridge_lamp','点亮山上的灯',-102,-230,2,'light',null,{cost:{glass:1,workshop_resin:1},tier:3});
site('slip','去船架选一条船',49,-60,3,'bench','船匠把手里的绳头递给你。',{question:'「盐场的人等着船。我的旧艇能开，船底有点漏。旁边还有条新船，差几块板，你会钉吗？」',choices:['解缆，马上开旧艇走（船况 55）','留下装好新船（船况 100）']});
for(const [id,name,cost] of [
 ['keel','装船底的梁',{bench_beam:1,driftwood:2}],['planks','钉好船身两边',{bench_board:3,rope:1}],
 ['seams','堵住木板缝',{workshop_resin:2,plant_fiber:2}],['launch','装上船舵，下水',{carpentry_wood:2,fixing_pin:2}]
])site(id,name,49,-60,3,'bench',id==='launch'?'船在长栈桥尽头。先朝东南开，跟着红灯走。过第二盏灯往东转，看到并排的两盏灯，再往东北去盐叶岛。':'这一步修好了。',{cost});
site('salt_ditch','沿盐田水沟看木牌',619,24,3,'staff','第四块牌说，涨潮时海水会从低处灌进盐田。要从盐田后面那条沟放淡水，田埂的闸开到第一道线。');
site('salt_aid','修盐渠，或找回育苗袋',643,7,3,'wheel','水流进盐田了，今年还能种。',{alternative:{name:'红树屿搁浅驳船',x:-624,z:-176,detail:'夹板下面有几袋没泡湿的种苗，够盐场再种一季。'},...quiz('按木牌写的，淡水该从哪条沟放进来？',['盐田前面的深沟','盐田后面的水沟'],1)});
site('tang','帮阿棠把人带出盐场',627,19.5,3,'person','阿棠把信塞进你手里。「黑岬还有个人叫老周，他知道谁没上船。替我把信带给他。铜钥匙在盐仓。」',{gift:{zhou_letter:1}});
site('salt_door','挖开盐仓的门',648,-37,3,'locker','盐砖清开了，可以进仓库了。',{tool:'shovel'});
site('ledger','读盐工领料账本',644,-50,3,'book','钥匙埋在第三排盐砖下。带上铲子。');
site('key','去盐仓找铜钥匙',656,-50,3,'locker','挖到铜钥匙了。它能打开南礁的储藏室。',{tool:'shovel',gift:{copper_key:1}});
site('soundings','下水找通往水下站的绳子',57,27,4,'staff','跟着黄绳去水下站，跟着黑绳去沉船。回来时沿原来的绳子游。');
site('buoy_line','在水下站绑浮标',44,33,4,'water','浮标绑好了。回程时沿绳游。',{cost:{rope:1,empty_shell:1}});
site('wind','下水看看风往哪边吹',37,43,4,'staff');
site('archive','去水下站找梅拉的记录',25,54,4,'book',null,{alternative:{name:'沉船里的备用值班本',x:-25,z:2022,detail:'防水筒里有一份值班记录。那晚只关了中间那盏灯，岸边的两盏一直亮着。'}});
site('roster','查清哪盏灯被关了',30,52,4,'wheel','值班人是梅拉。她只关了中央灯，近岸两盏还亮着。',quiz('梅拉关的是哪盏灯？',['整座港口的灯','只关了中间那盏灯'],1));
site('airbox','找水下能换气的地方，打开箱子',33,47,4,'locker',null,{tier:4});
site('shen','去南礁找沈工',202,1868,5,'person','沈工：「我留下来修船。船长把本子塞在船头了，你自己去翻翻。」',{cost:{roast_plant:2,workshop_iron:3}});
site('cargo','去旧货场看撞痕',140,1790,5,'locker','船先撞上外礁，桅杆才断。');
site('keel_log','查看船头编号',-28,1998,5,'staff','船头编号和货签对得上。海图里的航道其实是浅礁。');
site('reef_survey','量水深，改海图',223,1940,5,'staff','旧图上这条路画错了。水底有块大浅礁，船不能从上面过。',{alternative:{name:'松脊旧瞭望架',x:1170,z:-746,detail:'从旧瞭望架往下看，两条线指的地方刚好有浅礁。旧图把这里画成了航道。'}});
site('captain','去船头找船长的本子',-39,2002,5,'book');
site('reef_door','用盐仓铜钥匙开门',-24,1671,5,'locker','门开了。左墙有大副的留言。',{tool:'copper_key'});
site('crowbar','用铜钥匙打开储藏室',-16,1650,5,'locker','储藏室里有一根能用的撬棍。',{tool:'copper_key',gift:{crowbar:1}});
site('brace','回港加固船身',49,-60,6,'bench','船身加固了。可以去西北的黑岬岛。',{cost:{rain_board:2,reinforced_rope:1,fixing_pin:2}});
site('scout','绕过黑岬的看守',-1008,-604,6,'vane','绕过前哨了。水泵声从坡下的机房传来。',{alternative:{name:'守卫前哨',x:-984,z:-639}});
site('bulkhead','撬开机房的门',-1031,-656,6,'locker','舱门开了，老周在里面。',{tool:'crowbar'});
site('pump','抽掉机房楼下的水',-1039,-677,6,'wheel','积水排掉了，可以下楼。',quiz('打开哪只阀门能抽掉楼下的水？',['下面的阀门','上面的阀门'],0));
site('power','接上机房的灯',-1023,-685,6,'light','机房来电了。',{cost:{copper:1,workshop_resin:1}});
site('zhou','去机房找老周',-1031,-689,6,'person','老周摘下手套，把最后的齿轮匣放到桌上。',{question:'老周把手按在齿轮匣上，说：「你也来拿名单？谁让你来的？」',choices:['给老周看阿棠的信','上去抢齿轮匣'],gift:{gearbox:1}});
site('west_book','看长风岛的交班本',-294,923,7,'book');
site('west_vane','调西边的风标',-1216,761,7,'vane',null,quiz('哪一面要朝北？',['一道浅痕','三道深槽'],1));
site('east_staff','看雾岭岛的水位尺',1080,1473,7,'staff');
site('east_drum','调东边的钟',1247,778,7,'wheel',null,quiz('尺子应该往哪边调？',['往下调一格，对准那圈贝壳','往上调一格，对准旧漆线'],0));
site('aligned','回初望屿对好灯和钟',-11,472,7,'wheel',null,{...quiz('西边的灯早一拍，东边的钟晚两拍。中间差几拍？',['一拍','三拍'],1),tool:'gearbox'});
site('plate','主灯旁的维修说明',-118,-240,8,'book','先去锻修台做镜片，再到主灯旁装光学台。',{tier:5});
site('forge','修起锻修台',-110,-238,8,'bench','锻修台能用了，可以做镜片和铜块。',{cost:{cut_stone:4,mortar:3,fixing_pin:1}});
site('optics','安装光学台',-98,-244,8,'bench','带上镜片和铜块，在主灯旁的光学台做镜座。',{cost:{lens_glass:1,mortar:2,fixing_pin:1}});
site('relay','接回主灯的电线',-92,-235,8,'light','电线接好了。现在可以装镜座。',{cost:{copper:2}});
site('mount','装回主灯的镜座',-101,-248,8,'light','镜座装好了。去港口和山脊试灯。',{cost:{lens_mount:1}});
site('aim_harbor','把港口的灯对准主塔',47,-67,8,'light','港灯对准了主塔。');
site('aim_ridge','把山上的灯对准主塔',-101,-227,8,'light','山上的灯也对准主塔了。');
site('tang_reply','把新海图交给阿棠',627,19.5,8,'person','你把交班本背面那行字念给阿棠。她听到弟弟的名字，才把一直攥着的信放下。「他活着就好。去港口看一眼，沈工的船能不能进来？」');
site('shen_reply','回港等沈工闪灯',51,-69,8,'relay','港口先闪一下，山上的灯跟着亮。过了三拍，南礁的灯亮了好一会儿。沈工看懂了，新路线走得通。');
site('ending','决定发哪个信号',-101,-248,8,'wheel',story.choice,{question:'主灯修好了。要发哪种信号？选好后不能更改。',choices:['向大陆求援','留下守灯']});
for(const p of points)if(['cave','cargo','keel_log','west_book','east_staff','parts','ledger'].includes(p.id))p.surveyEarly=true;
export const route=points.slice();
for(const p of route)if(p.alternative)points.push({...p,...p.alternative,alternate:true,...(p.id==='salt_aid'?{choices:undefined,answer:undefined,question:undefined}:{})});
function side(id,name,x,z,kind,extra={}){return site(id,name,x,z,-1,kind,null,extra);}
side('ferry_return','开渡船回初望屿',54.2,22,'ferry',{y:2.3,needs:['harbor']});
side('salt-gate-sign','盐田水闸旁的木牌',639,11,'staff',{detail:'关上海水那边的闸，从后面的沟往盐田放水。田埂的闸开到第一道线就够了。'});
side('salt-level-mark','田埂上的两道水痕',648,11,'staff',{detail:'水到第一道线就会流进小沟。到第二道线就漫过田埂了。'});
side('letter','漂瓶里的半封信',-637,-144,'mail');
side('reply','分叉树下的回信',1014,-586,'mail',{needs:['letter']});
side('rain_tank','没水的水站',1082,-612,'water');
side('rain_gauge','吊桥旁的水位尺',1278,-765,'staff',{needs:['rain_tank']});
side('rain_filter','桥下的滤水池',1304,-569,'water',{needs:['rain_tank']});
side('rain_gate','东边的水闸',1377,-688,'wheel',{needs:['rain_filter','rain_gauge'],...quiz('打开哪条水路？',['有鱼的开到第三格','有叶子的开到第一格','有叶子的开到第三格'],2)});
side('mate','大副留下的字',-32,1654,'book',{detail:'我们的船撞上浅礁，都爬上了南礁。是海图画错了。后来有一艘船来过，船上没人。'});
side('marks','机房墙上的刻痕',-1039,-673,'book',{detail:'墙上有二十七道刻痕。最后一道旁有封没寄出去的信。'});
side('backup','水下站里的备用记录',36,40,'book');
const fpos=[[-46,-105],[53,-61],[-80,-163],[-67,-157],[1304,-505],[-1096,868],[-682,-214],[586,33],[-115,-236],[-14,536],[-120,-242],[1321,-496],[-106,-239],[-660,-250],[-1100,850],[1180,1130],[-40,1990],[-1000,-640],[1362,-836]];
catalog.discoveries.forEach((d,i)=>side(d.id,d.name,...fpos[i],'book',{detail:d.text,gift:d.gift,tier:({F01:1,F05:3,F08:3,F11:4,F12:4})[d.id]}));
side('F11','断桅旁的浮标',-29,2020,'staff',{detail:'从浮标往前是船头和能换气的地方。回水面时，沿着白贝壳往上游。',gift:{copper:2},tier:4});
for(const [id,name,x,z,detail,gift] of [
 ['shaft','石井里的旧绳子',-1032,821,'石台上系着一根绳。顺着斜坡能走回上面，也可以用绳子直接爬上去。',{cut_stone:4}],
 ['tide_arch','退潮时能进的海洞',40,444,'洞里两个贝壳印之间有条小路。涨潮堵住低处的入口时，从旁边高一点的洞口回岸。',{empty_shell:3}],
 ['white_tunnel','白礁下能换气的地方',32,49,'跟着铜管往上游，能找到露出水面的地方。可以在那儿换口气再游。',{filter_core:1}],
 ['eye','山洞里的针线箱',1247,778,'绕过石柱，从没风的洞口出去就是缓坡。',{old_cloth:3}],
 ['mast','沉船里的打捞笔记',-29,2025,'沿断桅上的绳子从船左边进去。右边有个标记，那儿能换气。记好船舱的编号就可以回去了。',{copper:3,glass:1}]
])side(id,name,x,z,'book',{detail,gift});
// Landmarks on the new terrain: hidden until a rumour puts a "?" on the chart (rumorOf = the site whose completion brings the rumour).
side('wreck-cove','沉船湾的宝箱',1376,-806,'wreck',{hidden:true,rumorOf:'reef_survey',detail:'北边海湾有半截沉船。撬开舱里的箱子，里面还有玻璃、铜片和一罐颜料。',gift:{glass:2,copper:2,old_cloth:2,pigment:1}});
side('cape-lookout','黑岬废瞭望塔',-1234,-871,'lookout',{hidden:true,rumorOf:'zhou',detail:'塔还立在西岸山坡上。爬上去可以把附近的海岸和北边的航道记到海图上。',lookout:16});
side('booby-stack','鲣鸟海蚀柱',-78,1371,'staff',{hidden:true,rumorOf:'shen',detail:'鲣鸟在石顶筑巢，巢边散着空贝壳和缠成一团的海草。站在这儿能看见南礁西南边的海湾。',gift:{empty_shell:2,seaweed:2}});
// A pair of canoes links the mangrove dock with the tidal creek.
side('canoe-creek','红树林水道的独木舟',-629,-207,'canoe',{detail:'一条独木舟泊在树根间，顺着潮沟能划回泊位。',to:[-545,-170]});
side('canoe-dock','独木舟',-545,-170,'canoe',{detail:'乘独木舟逆着潮沟进红树林。',to:[-629,-207]});
// Notice boards: repeatable barter, once per offer per game day (Commission.js).
side('board-port','委托板',53,-72,'board',{board:'port',detail:'白墙港的委托板。每项委托每天可交一次。'});
side('board-salt','委托板',603,-9,'board',{board:'salt',detail:'盐场的委托板。每项委托每天可交一次。'});
side('board-reef','委托板',206,1871,'board',{board:'reef',detail:'南礁修船棚旁的委托板。每项委托每天可交一次。'});
// The salt plot only yields once the salt channel is repaired (salt_aid).
side('salt-plot','盐田菜畦',612,22,'water',{plot:true,detail:'水沟修好后，这里能种盐生菜。坏掉的食物可以拿来当肥料。'});
// Mail-boat piles: three islands after their story beats, and an outbound pile at the harbour. Each crossing costs three rations.
side('ferry-salt','回港渡船：盐叶岛',531,69,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船费是三份干粮。'});
side('ferry-reef','回港渡船：南礁岛',110,1363,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船费是三份干粮。'});
side('ferry-cape','回港渡船：黑岬岛',-932,-487,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船费是三份干粮。'});
side('ferry-out','邮渡出港',54.2,16,'ferry',{y:2.3,fare:{trip_food:3},dest:'islands',detail:'从白墙港乘邮渡去已经通航的岛。船费是三份干粮。'});
import {surveySites,epilogues} from './CoastalSurvey.js';
export const wildlifeClues=[
 ['tracks-hare',9,500,'草丛边的兔脚印','附近有兔子。它们喜欢躲在矮树丛里。'],
 ['tracks-boar',-123,-225,'倒下的围栏旁有野猪脚印','野猪在这里拱过土。沿水沟往上走就是旧梯田。'],
 ['tracks-goat',-682,852,'石头边的山羊脚印','山羊从这里绕到了没风的那面山坡。'],
 ['tracks-octopus',-32,2021,'沉船旁的一堆空贝壳','贝壳刚碎不久，船底的绳子也被拖歪了。沿绳子的外侧游，能绕过它的窝。'],
].map(([id,x,z,name,detail])=>({id,x,z,name,detail,kind:'track'}));
export const sites=[...points,...surveySites,...epilogues,...headlandSites];
export const supplies=[
 ['wrack','漂木堆','drift',{driftwood:10,old_cloth:3,empty_shell:3,seawater:4}],
 ['grove','林边果丛','fruit',{plant_fiber:17,berries:8,carpentry_wood:8,workshop_resin:4}],
 ['spring','林下蓄水桶','wooden_bucket_01',{raw_water:8,wet_clay:5,boiled_water:2}],
 ['quarry','碎石堆','gravel',{carpentry_flint:7,cut_stone:6,fire_sand:8,pigment:2}],
 ['salvage','旧船零件','metal_toolbox',{workshop_iron:7,glass:3,salt:3}]
];
// Retain each site's ID so cool-downs and older cartography survive the move.
const regionalSupplies={
 'salt-wrack':{x:610,z:16,name:'盐工的干粮架',prop:'wooden_crate_01',gift:{driftwood:7,old_cloth:3,empty_shell:3,seawater:4,salt:5}},
 'reef-salvage':{x:-44,z:1994,name:'断桅下的箱子',gift:{workshop_iron:10,glass:3,copper:6,salt:2}},
 'west-salvage':{x:-1014,z:827,name:'索道山顶站的备用零件',gift:{workshop_iron:7,glass:2,copper:3,fixing_pin:1}},
 'east-spring':{x:1090,z:1463,name:'雾岭南岸的水槽',gift:{raw_water:8,wet_clay:3,boiled_water:3}}
};
export const resources=[];
for(const [id,x,z] of [['port',49,-79],...islands.map(a=>[a.id,a.x,a.z])]){
 supplies.forEach(([type,name,prop,gift],i)=>{
  const dx=[-8,8,1,-12,13][i],dz=[6,-9,-15,-8,4][i];
  resources.push({id:id+'-'+type,x:x+dx,z:z+dz,name,kind:'gather',prop,gift,regrow:type==='spring'?150:2880,supply:true,...regionalSupplies[id+'-'+type]});
 });
}
// Visible finds along the approaches give each expedition a choice of supply stops.
for(const [id,x,z,name,prop,gift,regrow] of [
 ['first-drift',-4,532,'沙滩漂木','drift',{driftwood:4,plant_fiber:3},820],
 ['first-berries',6,505,'野果丛','fruit',{berries:4,plant_fiber:3},640],
 ['first-tide',7,534,'潮池贝壳','shells',{empty_shell:3,seaweed:3,seawater:2},430],
 ['port-reeds',-42,-112,'谷口草丛','reeds',{plant_fiber:5,berries:1},550],
 ['port-stream',-85,-165,'柏树根下的淡水','wooden_bucket_01',{raw_water:6,wet_clay:3},140],
 ['port-pins',-117,-231,'旧砖窑旁的铁件','metal_toolbox',{workshop_iron:3,copper:2},1440],
 ['pine-stream',1301,-518,'瀑布边的湿黏土','gravel',{raw_water:8,wet_clay:6},180],
 ['salt-dried',635,17,'盐田边的风干粮','wooden_crate_02',{trip_food:3,salt:2},420],
 ['salt-flats',531,75,'盐滩上的盐和贝壳','shells',{salt:5,empty_shell:4},700],
 ['mangrove-cane',-641,-147,'泥岸莎草','reeds',{plant_fiber:8,wet_clay:3},740],
 ['west-stone',-1031,830,'绳子下面的燧石','gravel',{cut_stone:6,carpentry_flint:6},1440],
 ['east-log',1242,785,'风口落下的松木','drift',{driftwood:5,carpentry_wood:4,workshop_resin:2},1100],
 ['reef-tangle',-25,2014,'浮标旁的海草结','reeds',{seaweed:6,empty_shell:3},480],
 ['cape-wreck',-1045,-632,'旧仓外的修船工具','metal_toolbox',{copper:4,glass:2},1220]
])resources.push({id,x,z,name,kind:'gather',prop,gift,regrow});
// Tide pools only yield around low water; the generic salvage piles no longer carry copper (the regional caches still do).
for(const r of resources)if(['first-tide','reef-tangle'].includes(r.id))r.tide='low';
