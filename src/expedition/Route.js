import {headlandSites} from './Headland.js';
import {story} from './Story.js';
import catalog from './Catalog.js';
import {islands} from './Archipelago.js';
export const chapters=['序章 · 初望屿','第一章 · 港口回声','第二章 · 断路','第三章 · 空船','第四章 · 潮下信号','第五章 · 触礁之夜','第六章 · 黑岬','第七章 · 雾中双台','第八章 · 回到灯塔'];
export const firstPier={x:-10,z:541,width:1.7,length:18,top:1.265};
const points=[];
function site(id,name,x,z,chapter,kind,detail,options={}){
 const p={id,name,x,z,chapter,kind,detail:detail||story[id]||catalog.notes[id],...options};points.push(p);return p;
}
const quiz=(question,choices,answer)=>({question,choices,answer});
site('wreck','搁浅邮筒',1,525,0,'mail',null,{gift:{boiled_water:2,berries:3}});
site('staff','东北岸潮尺',30,454,0,'staff');
site('bell','南岸信号灯',-14,520,0,'light',null,quiz('该怎么向雾里的船打灯？',['两长一短','一长两短'],1));
site('harbor','乘摆渡船送信',firstPier.x,firstPier.z+firstPier.length/2-.18,0,'ferry','船靠上白墙港。摆渡人把邮袋收好，说阿棠出海前来问过，西边栈桥还留着一本搭棚札记。',{y:firstPier.top});
site('log','避风札记',53,-73,1,'mail','把棚口背对海风。沿旧港西边的木桩上坡，到老柏树下找地图。',{tier:1});
site('wreckage','检查岸上的船货',35,-57,1,'locker','一批是渔具，另一批来自失事拖船。袋底有块信号片。',{gift:{signal_plate:1}});
site('camp','搭起第一处营地',42,-77,1,'camp','棚子搭好了，火也生起来了。以后可以回这里休息。',{camp:true});
site('cave','老柏树下的地图',-96,-177,1,'book','石壁上刻着两条回港的路：一条经过泉眼，一条翻过山脊。');
site('harbor_lamp','旧港第一盏灯',48,-69,1,'light',story.chapter1,{tier:2});
site('parts','维修备件单',23,-154,2,'book');
site('cut_route','从断桥或干渠抵达山脊',-66,-198,2,'book','过断桥，或走东边的干渠，都能到提欧的维修棚。',{alternative:{name:'干渠旁路',x:-53,z:-202}});
site('theo','提欧维修站',-85,-215,2,'bench');
site('ridge_lamp','山脊副灯',-102,-230,2,'light',null,{cost:{glass:1,workshop_resin:1},tier:3});
site('slip','修复旧港泊位',49,-60,3,'bench','船架还能用。先铺龙骨，再装侧板、填缝、装舵。',{cost:{driftwood:3}});
for(const [id,name,cost] of [
 ['keel','铺龙骨',{bench_beam:1,driftwood:2}],['planks','包舷板',{bench_board:3,rope:1}],
 ['seams','填舷缝',{workshop_resin:2,plant_fiber:2}],['launch','装舵下水',{carpentry_wood:2,fixing_pin:2}]
])site(id,name,49,-60,3,'bench',id==='launch'?'船在长栈桥尽头。向东南跟着红灯出湾，过第二盏灯转东。在成对灯标处转东北，到盐叶岛靠岸。':'这一步修好了。',{cost});
site('salt_ditch','沿排水沟查清疏散路线',619,24,3,'staff','第四块木牌指着盐场后面的溢流渠。低处是海口，涨潮时倒灌。背风木堰顶上没有盐渍，田埂旧水痕停在第一道。');
site('salt_aid','修通盐渠或取回补给驳船上的物资',643,7,3,'wheel','水流进盐田了，今年还能种。',{alternative:{name:'红树屿搁浅驳船',x:-624,z:-176,detail:'你在驳船鱼舱的夹板下找到了干燥的育苗袋，足够盐场恢复一季。'},...quiz('从闸口木牌看，先打开哪条回水路？',['晒田深沟','背风的溢流渠'],1)});
site('tang','晒盐场的阿棠',599,-12,3,'person','阿棠：你带来了初望屿的邮袋？里面那封信是我留下的。我本想在白墙港接你，后来回盐场帮人撤离，没能赶上最后一班渡船。你去盐仓拿钥匙吧，再把这封信交给黑岬的老周。',{cost:{boiled_water:3,warm_cloth:1},gift:{zhou_letter:1}});
site('salt_door','挖开盐仓舱门',648,-37,3,'locker','盐砖清开了，可以进仓库了。',{tool:'shovel'});
site('ledger','读盐工领料账本',644,-50,3,'book','钥匙埋在第三排盐砖下。带上铲子。');
site('key','盐仓深处的铜钥匙',656,-50,3,'locker','挖到铜钥匙了。它能打开南礁的储藏室。',{tool:'shovel',gift:{copper_key:1}});
site('soundings','下水查看标尺',57,27,4,'staff','黄绳通向水房，黑绳通向沉船。沿绳可以回到水面。');
site('buoy_line','在水下站绑浮标',44,33,4,'water','浮标绑好了。回程时沿绳游。',{cost:{rope:1,empty_shell:1}});
site('wind','潜读风向石',37,43,4,'staff');
site('archive','沉水信号站 · 守灯人档案',25,54,4,'book',null,{alternative:{name:'沉桅旁舱 · 灯序备份',x:-25,z:2022,detail:'拖船的抄件仍在防水筒里。应急时只断中央灯，两处近岸分区灯始终亮着。'}});
site('roster','核对值班表与两套灯序',30,52,4,'wheel','值班人是梅拉。她只关了中央灯，近岸两盏还亮着。',quiz('哪一组回路被主动断开？',['整座港口的灯','单独关闭中央航标'],1));
site('airbox','气穴防浪储物箱',33,47,4,'locker',null,{tier:4});
site('shen','南礁的沈工',202,1868,5,'person','沈工：我留下修船。他把日志藏在搁浅的船首，你自己去读，比听我说好。',{cost:{roast_plant:2,workshop_iron:3}});
site('cargo','南礁旧货场的撞痕',140,1790,5,'locker','船先撞上外礁，桅杆才断。');
site('keel_log','查看船头编号',-28,1998,5,'staff','船头编号和货签对得上。海图里的航道其实是浅礁。');
site('reef_survey','量外礁水线或修复松脊瞭望点',223,1940,5,'staff','外礁露头和拖缆木桩对上了。旧图画成水道的地方，水线下就是礁脊。',{alternative:{name:'松脊旧瞭望架',x:1170,z:-746,detail:'旧瞭望架的两条准线交在切断航线的浅礁上。'}});
site('captain','搁浅船首 · 船长日志',-39,2002,5,'book');
site('reef_door','用盐仓铜钥匙开门',-24,1671,5,'locker','门开了。左墙有大副的留言。',{tool:'copper_key'});
site('crowbar','用铜钥匙打开储藏室',-16,1650,5,'locker','储藏室里有一根能用的撬棍。',{tool:'copper_key',gift:{crowbar:1}});
site('brace','回港加固船身',49,-60,6,'bench','船身加固了。可以去西北的黑岬岛。',{cost:{rain_board:2,reinforced_rope:1,fixing_pin:2}});
site('scout','从背风坡或前哨进入黑岬',-1008,-604,6,'vane','绕过前哨了。水泵声从坡下的机房传来。',{alternative:{name:'守卫前哨',x:-984,z:-639}});
site('bulkhead','撬开黑岬机房',-1031,-656,6,'locker','舱门开了，老周在里面。',{tool:'crowbar'});
site('pump','给机房侧舱排水',-1039,-677,6,'wheel','积水排掉了，可以下楼。',quiz('先开哪边，才能排掉底舱积水？',['低位旁通阀','屋顶通气阀'],0));
site('power','恢复黑岬机房照明',-1023,-685,6,'light','机房来电了。',{cost:{copper:1,workshop_resin:1}});
site('zhou','黑岬机房 · 老周',-1031,-689,6,'person','老周摘下手套，把最后的齿轮匣放到桌上。',{question:'老周的手一直按在齿轮匣上。',choices:['递上阿棠的亲笔信','顶住舱门，夺回齿轮匣'],gift:{gearbox:1}});
site('west_book','长风哨交班簿',-294,923,7,'book');
site('west_vane','西岭风哨',-1216,761,7,'vane',null,quiz('哪一面应转向北方？',['一道浅痕','三道深槽'],1));
site('east_staff','雾岭岛南岸潮尺',1080,1473,7,'staff');
site('east_drum','雾钟记录鼓',1247,778,7,'wheel',null,quiz('怎样校正记录鼓？',['降一格，对准贝壳带','升一格，对准旧漆'],0));
site('aligned','初望屿校时台',-11,472,7,'wheel',null,{...quiz('西光早一拍，东钟晚两拍，两岸应留多久？',['一拍','三拍'],1),tool:'gearbox'});
site('plate','北岬检修铭牌',-118,-240,8,'book','先去锻修台做镜片，再到主灯旁装光学台。',{tier:5});
site('forge','修起锻修台',-110,-238,8,'bench','锻修台能用了，可以做镜片和铜触块。',{cost:{cut_stone:4,mortar:3,fixing_pin:1}});
site('optics','安装光学台',-98,-244,8,'bench','把磨好的镜片和铜触块带到这里，按 B 加工信标镜座。',{cost:{lens_glass:1,mortar:2,fixing_pin:1}});
site('relay','重接继电杆',-92,-235,8,'light','电线接好了。现在可以装镜座。',{cost:{copper:2}});
site('mount','主灯装回镜座',-101,-248,8,'light','镜座装好了。去港口和山脊试灯。',{cost:{lens_mount:1}});
site('aim_harbor','对向石 · 港口',47,-67,8,'light','港灯对准了主塔。');
site('aim_ridge','对向石 · 山脊',-101,-227,8,'light','山脊副灯也对准了。');
site('tang_reply','把更正的海图送给阿棠',599,-12,8,'person','阿棠在浅礁旁添上三处回光刻度：下次涨潮照这条线进港。她把回信交给你，并托你回港收沈工的试灯信号。');
site('shen_reply','在白墙港接收沈工的回灯',51,-69,8,'relay','你照阿棠留下的刻度试灯。旧港回一短闪，山脊随后应灯。三拍以后，南礁的长光穿过湾口。沈工已确认新航线。');
site('ending','主灯控制台',-101,-248,8,'wheel',story.choice,{question:'主灯修好了。要发哪种信号？选好后不能更改。',choices:['向大陆求援','留下守灯']});
for(const p of points)if(['cave','cargo','keel_log','west_book','east_staff','parts','ledger'].includes(p.id))p.surveyEarly=true;
export const route=points.slice();
for(const p of route)if(p.alternative)points.push({...p,...p.alternative,alternate:true,...(p.id==='salt_aid'?{choices:undefined,answer:undefined,question:undefined}:{})});
function side(id,name,x,z,kind,extra={}){return site(id,name,x,z,-1,kind,null,extra);}
side('ferry_return','乘邮渡回初望屿',58,-62,'ferry',{needs:['harbor']});
side('salt-gate-sign','第三号盐闸的旧闸牌',639,11,'staff',{detail:'咸水会从海口倒灌。清水须漫过背风槽的木堰，盐田只收第一道刻线的来水。'});
side('salt-level-mark','田埂上的两道水痕',648,11,'staff',{detail:'第一道水痕下有分流的小孔。第二道已经越过堤沿，旧木板上留下了一片咸泥。'});
side('letter','漂瓶里的半封信',-637,-144,'mail');
side('reply','分叉树下的回信',1014,-586,'mail',{needs:['letter']});
side('rain_tank','背水人的空水站',1082,-612,'water');
side('rain_gauge','吊桥雨尺',1278,-765,'staff',{needs:['rain_tank']});
side('rain_filter','谷底长叶滤床',1304,-569,'water',{needs:['rain_tank']});
side('rain_gate','分水匣',1377,-688,'wheel',{needs:['rain_filter','rain_gauge'],...quiz('打开哪条水路？',['鱼纹第三格','叶纹第一格','叶纹第三格'],2)});
side('mate','大副留下的字',-32,1654,'book',{detail:'灯灭那夜我们撞上了礁脊外沿，人都爬上了南礁。守灯人没有错，是海图错了。后来只回来过空船。'});
side('marks','机房墙上的刻痕',-1039,-673,'book',{detail:'整整二十七道。最后一道旁边，多了一封没能寄出去的家书。'});
side('backup','技术水房备份',36,40,'book');
const fpos=[[-46,-105],[53,-61],[-80,-163],[-67,-157],[1304,-505],[-1096,868],[-682,-214],[586,33],[-115,-236],[-14,536],[-120,-242],[1321,-496],[-106,-239],[-660,-250],[-1100,850],[1180,1130],[-40,1990],[-1000,-640],[1362,-836]];
catalog.discoveries.forEach((d,i)=>side(d.id,d.name,...fpos[i],'book',{detail:d.text,gift:d.gift,tier:({F01:1,F05:3,F08:3,F11:4,F12:4})[d.id]}));
side('F11','沉桅浮标',-29,2020,'staff',{detail:'浮标的两道刻痕指向船首与气穴。退路沿白色贝壳带上浮。',gift:{copper:2},tier:4});
for(const [id,name,x,z,detail,gift] of [
 ['shaft','碎石竖井 · 回程标桩',-1032,821,'岩架上系着旧吊索。沿螺旋坡能绕回上层，沿绳座能直接往返。',{cut_stone:4}],
 ['tide_arch','低潮海拱 · 洞顶刻线',40,444,'石柱上的两道贝壳带之间，有一条背浪的退路。浪头盖住低门时，从旁边的高口回岸。',{empty_shell:3}],
 ['white_tunnel','白礁潜廊 · 换气标记',32,49,'铜管末端通向高处气穴。带着这条回程线，潜水不必一口气游完全程。',{filter_core:1}],
 ['eye','风眼裂洞 · 缝补箱',1247,778,'迎风入口的布条朝内卷。绕过石柱，从背风口出去就是缓坡。',{old_cloth:3}],
 ['mast','沉桅深窟 · 打捞册',-29,2025,'断桅系着浮绳，短潜穿过左舷，右舷有换气标。记下舱号即可返回。',{copper:3,glass:1}]
])side(id,name,x,z,'book',{detail,gift});
// Landmarks on the new terrain: hidden until a rumour puts a "?" on the chart (rumorOf = the site whose completion brings the rumour).
side('wreck-cove','沉船湾的宝箱',1376,-806,'wreck',{hidden:true,rumorOf:'reef_survey',detail:'半截船首卡在北面的湾里，舱内一只宝箱还扣着铜锁。撬开后只剩几块玻璃、铜片和一小罐松烟，拿走的人早已不在。',gift:{glass:2,copper:2,old_cloth:2,pigment:1}});
side('cape-lookout','黑岬废瞭望塔',-1234,-871,'lookout',{hidden:true,rumorOf:'zhou',detail:'塔架还立在西岸台地顶上。爬上去，海蚀柱群和北面的航线一目了然，方圆三百多米的海岸都记进了海图。',lookout:16});
side('booby-stack','鲣鸟海蚀柱',-78,1371,'staff',{hidden:true,rumorOf:'shen',detail:'鲣鸟在石顶筑巢，巢边散着空贝壳和缠成一团的海草。从这里回望南礁，整个西南湾一览无余。',gift:{empty_shell:2,seaweed:2}});
// A pair of canoes links the mangrove dock with the tidal creek.
side('canoe-creek','红树林水道的独木舟',-629,-207,'canoe',{detail:'一条独木舟泊在树根间，顺着潮沟能划回泊位。',to:[-545,-170]});
side('canoe-dock','独木舟',-545,-170,'canoe',{detail:'乘独木舟逆着潮沟进红树林。',to:[-629,-207]});
// Notice boards: repeatable barter, once per offer per game day (Commission.js).
side('board-port','委托板',53,-72,'board',{board:'port',detail:'白墙港的委托板。每项委托每天可交一次。'});
side('board-salt','委托板',603,-9,'board',{board:'salt',detail:'盐场的委托板。每项委托每天可交一次。'});
side('board-reef','委托板',206,1871,'board',{board:'reef',detail:'南礁修船棚旁的委托板。每项委托每天可交一次。'});
// The salt plot only yields once the salt channel is repaired (salt_aid).
side('salt-plot','盐田菜畦',612,22,'water',{plot:true,detail:'修渠后返潮的盐田边能种盐生菜。腐坏的食物可以当肥料。'});
// Mail-boat piles: three islands after their story beats, and an outbound pile at the harbour. Each crossing costs three rations.
side('ferry-salt','邮渡桩 · 盐叶岛',531,69,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船资三份干粮。'});
side('ferry-reef','邮渡桩 · 南礁岛',110,1363,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船资三份干粮。'});
side('ferry-cape','邮渡桩 · 黑岬岛',-932,-487,'ferry',{fare:{trip_food:3},dest:'port',detail:'乘邮渡回白墙港。船资三份干粮。'});
side('ferry-out','邮渡出港',63,-66,'ferry',{fare:{trip_food:3},dest:'islands',detail:'从白墙港乘邮渡去已经通航的岛。船资三份干粮。'});
import {surveySites,epilogues} from './CoastalSurvey.js';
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
 'reef-salvage':{x:-44,z:1994,name:'断桅下的回收箱',gift:{workshop_iron:10,glass:3,copper:6,salt:2}},
 'west-salvage':{x:-1014,z:827,name:'索道上站的备件',gift:{workshop_iron:7,glass:2,copper:3,fixing_pin:1}},
 'east-spring':{x:1090,z:1463,name:'雾岭南岸饮槽',gift:{raw_water:8,wet_clay:3,boiled_water:3}}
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
 ['port-pins',-117,-231,'废窑掉落的金属扣件','metal_toolbox',{workshop_iron:3,copper:2},1440],
 ['pine-stream',1301,-518,'瀑布边的湿黏土','gravel',{raw_water:8,wet_clay:6},180],
 ['salt-dried',635,17,'盐田边的风干粮','wooden_crate_02',{trip_food:3,salt:2},420],
 ['salt-flats',531,75,'盐滩上的结晶与空壳','shells',{salt:5,empty_shell:4},700],
 ['mangrove-cane',-641,-147,'泥岸莎草','reeds',{plant_fiber:8,wet_clay:3},740],
 ['west-stone',-1031,830,'吊索下的燧石脉','gravel',{cut_stone:6,carpentry_flint:6},1440],
 ['east-log',1242,785,'风口落下的松木','drift',{driftwood:5,carpentry_wood:4,workshop_resin:2},1100],
 ['reef-tangle',-25,2014,'浮标旁的海草结','reeds',{seaweed:6,empty_shell:3},480],
 ['cape-wreck',-1045,-632,'旧仓外的修船工具','metal_toolbox',{copper:4,glass:2},1220]
])resources.push({id,x,z,name,kind:'gather',prop,gift,regrow});
// Tide pools only yield around low water; the generic salvage piles no longer carry copper (the regional caches still do).
for(const r of resources)if(['first-tide','reef-tangle'].includes(r.id))r.tide='low';
