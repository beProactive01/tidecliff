import {sites,wildlifeClues} from './Route.js';
import {endingText,reefSurveyText} from './Story.js';
import {headlandJournal} from './Headland.js';
import {fieldList} from './FieldList.js';

// Titles written by saves from before the copy update. Site IDs stay the same.
const previousTitles={
 "staff":"去东北岸看水位尺", "bell":"回南岸给渡船打灯",
 "cut_route":"过断桥或绕干沟", "keel":"铺龙骨",
 "planks":"包舷板", "seams":"填舷缝",
 "launch":"装舵下水", "soundings":"下水查看标尺",
 "wind":"下水看风向石", "archive":"找水下的信号记录",
 "airbox":"打开气穴里的箱子", "captain":"去船首找船长的记录",
 "scout":"从背风坡或前哨进黑岬", "pump":"给机房侧舱排水",
 "aligned":"回初望屿对信号", "plate":"北岬检修铭牌",
 "relay":"重接继电杆", "mount":"主灯装回镜座",
 "aim_harbor":"对向石 · 港口", "aim_ridge":"对向石 · 山脊",
 "tang_reply":"把更正的海图送给阿棠", "shen_reply":"在白墙港接收沈工的回灯",
 "cut_route:alt":"干渠旁路", "archive:alt":"沉桅旁舱 · 灯序备份",
 "salt-gate-sign":"第三号盐闸的旧闸牌", "rain_tank":"背水人的空水站",
 "rain_gauge":"吊桥雨尺", "rain_filter":"谷底长叶滤床",
 "rain_gate":"分水匣", "backup":"水房里的抄件",
 "F05":"双泉石坎", "F08":"盐桩铜牌",
 "F09":"暗砖试烧台", "F10":"潮线小池",
 "F12":"北岬检修铭牌", "C-falls":"双瀑水房",
 "C-kiln":"废窑夹层", "F13":"红树根系下的旧锚",
 "F11":"沉桅浮标", "shaft":"碎石竖井 · 回程标桩",
 "tide_arch":"低潮海拱 · 洞顶刻线", "white_tunnel":"白礁潜廊 · 换气标记",
 "eye":"风眼裂洞 · 缝补箱", "mast":"沉桅深窟 · 打捞册",
 "ferry-salt":"邮渡桩 · 盐叶岛", "ferry-reef":"邮渡桩 · 南礁岛",
 "ferry-cape":"邮渡桩 · 黑岬岛", "survey-west-0":"吊运班次牌",
 "survey-west-2":"山脊转角滑轮", "survey-west-3":"上站卷扬机",
 "survey-east-3":"哨台引水栅", "survey-reef-0":"巡礁人的帆布包",
 "survey-reef-1":"断舷内的压舱石", "survey-reef-2":"退潮桩上的索头",
 "survey-reef-3":"修船棚回航旗座", "survey-mangrove-0":"驳船货单",
 "survey-mangrove-2":"断掉的拖缆", "survey-mangrove-3":"修好驳船绞盘",
 "survey-pine-1":"瞭望架的准线", "survey-pine-2":"风口的旗索",
 "after-rescue-0":"救援船的回邮信袋", "after-rescue-1":"失事船铜牌拓印",
 "after-rescue-2":"盐工家属的回邮册", "after-rescue-3":"把回邮交上救援船",
 "after-stay-0":"港务员的换班铃", "after-stay-1":"西岭夜班签收簿",
 "after-stay-3":"初望屿的下一班守灯人", "headland-canvas":"树杈上的橙色风向袋",
 "headland-camp":"测深队的雨布营地", "headland-drum":"留在潮线的旧绞盘",
 "headland-door":"被树根缠住的站门", "headland-spool":"仪器架上的测深卷盘",
 "headland-shaft":"检修井底的绳梯", "headland-hatch":"西岬山坡的检修口",
 "tracks-hare":"草边的双行足印", "tracks-boar":"塌围栏旁的拱痕",
 "tracks-goat":"岩沿的蹄印", "tracks-octopus":"断桅旁堆叠的空壳",
};

const byTitle=new Map();
for(const site of [...sites,...wildlifeClues]){
 const old=previousTitles[site.id+(site.alternate?':alt':'')];
 for(const title of [site.name,...(old?[old]:[])]){
  if(!byTitle.has(title))byTitle.set(title,[]);
  byTitle.get(title).push(site);
 }
}

const previousHeadland={
 '西岬 · 测深铅绳':'headland-calibrated',
 '西岬 · 进入测深站':'headland-open',
 '西岬 · 检修井捷径':'headland-shortcut',
};
const fieldManta=fieldList.find(([,name])=>name==='蝠鲼')[3];
const previousEncounters={
 '沉船暗舱的安全时机':{title:'沉船旁的大鱿鱼',text:'你从旁边绕过去了。'},
 '林道上的领地动物':{title:'林子里的野猪',text:'你赶跑了野猪。'},
 '黑岬 · 被扣留':{title:'在黑岬被关起来了',text:'你没打过老周。看守把你关在机房的小房间里，东西放在门外。'},
 '黑岬 · 脱身':{title:'从机房出来了'},
};

export function refreshSavedJournal(state){
 for(const entry of state.journal){
  const encounter=previousEncounters[entry.title];
  if(encounter){
   for(const id of Object.keys(state.known))if(id.startsWith('encounter-')&&state.known[id]===entry.title)state.known[id]=encounter.title;
   Object.assign(entry,encounter);
   continue;
  }
  const headlandId=previousHeadland[entry.title];
  if(headlandId&&state.known[headlandId]===entry.title){
   const copy=headlandJournal[headlandId];
   state.known[headlandId]=entry.title=copy.title;
   entry.text=copy.text||(entry.text===copy.crank?copy.crank:copy.axe);
   continue;
  }
  if(entry.title==='观察 · 蝠鲼'&&state.evidence?.['field-manta']===entry.text){
   entry.title='看到了蝠鲼';
   entry.text=state.evidence['field-manta']=fieldManta;
   continue;
  }
  const candidates=byTitle.get(entry.title)||[];
  const site=candidates.find(({id,kind})=>state.known[id]===(kind==='headland'?entry.title:entry.text)||state.evidence?.[id]===entry.text);
  if(!site)continue;
  const {id}=site;
  const updated=id==='ending'?endingText(state):id==='reef_survey'?reefSurveyText:id==='zhou'||id==='slip'&&state.borrowedBoat!==undefined?entry.text:site.detail;
  if(!updated)continue;
  if(site.kind==='headland')state.known[id]=site.name;
  for(const notes of [state.known,state.evidence])for(const key of [id,({F01:'log',F08:'parts'})[id]]){
   if(key&&notes?.[key]===entry.text)notes[key]=updated;
  }
  entry.title=site.name;
  entry.text=updated;
 }
}
