import {fieldImage,itemImage} from './Pack.js';
import {element,glyph,title,filters,showFilter} from './Panels.js';
import {chapters,route} from './Route.js';
import {recipeList} from './Voyage.js';
import {fieldJournal} from './CoastalSurvey.js';

const prompts={
 wreck:'去海边那间木屋，看看邮筒里有没有信。',
 staff:'到岛的东北岸看水位尺。从那里能看见渡船。',
 bell:'回南岸取信的木屋。往西走约 15 米，木杆上挂着渡船的信号灯。',
 harbor:'从南岸木栈桥上渡船，沿航道绕岛，开到白墙港栈桥下船。',
 log:'去港口长栈桥西侧，找留下来的搭棚笔记。',
 wreckage:'看看岸边那批旧船货。翻翻最下面的袋子。',
 camp:'在港边搭一个简易棚，再搭个火塘生火。',
 cave:'沿港西边的木桩走。林子里有野猪，遇上可以绕岩石走。',
 harbor_lamp:'回旧港栈桥边，把港灯点起来。',
 parts:'到山脚找那张维修清单，上面写着要带什么。',
 cut_route:'修好断桥，或从东边的干沟绕过去。',
 theo:'去山坡上的维修棚，跟提欧说说港灯的事。',
 ridge_lamp:'带玻璃和树脂油去山顶，修完就能从上面看见港灯。',
 slip:'船匠有条旧艇可以马上开。想要船况好一点，可以留下把新船装完。',
 keel:'在船架上把船底的梁铺好。',
 planks:'拿木板和绳子，把船的两边围起来。',
 seams:'用树脂和纤维堵住板缝。',
 launch:'把舵装上，从港里的长栈桥下水。',
 salt_ditch:'沿盐田的排水沟走，读路边的木牌。',
 salt_aid:'修好盐田水闸，或者去红树屿的船上找种苗。',
 tang:'盐场有人被野猪堵住了。去找阿棠，她知道人在哪。',
 salt_door:'带铲子到盐仓，挖掉堵在门口的盐砖。',
 ledger:'进盐仓看看账本。铜钥匙的位置记在上面。',
 key:'拿铲子去盐仓里面，挖第三排盐砖下面。',
 soundings:'下水看两根绳分别通到哪儿，回程可以原路游回来。',
 buoy_line:'带绳子和空贝壳，在水下站绑个浮标。',
 wind:'下水看风向石，沿绳回来。留点氧气。',
 archive:'去水下站找记录。南礁沉船边上的小船舱里也有一份。',
 roster:'看看值班表和灯的记录，弄清那晚关了哪盏。',
 airbox:'沿水下站的绳往上游，找到能换气的地方。图纸在那儿的箱子里。',
 shen:'带吃的和旧铁件去修船棚，找沈工聊聊。',
 cargo:'去旧货场看撞痕，看看船哪儿先碰上礁。',
 keel_log:'看船头的编号，和岸上货箱的编号对一下。',
 reef_survey:'去量外礁水深，也可以从松脊岛的瞭望架找浅礁。找到后在海图上改航线。',
 captain:'去搁浅的船头，找船长留下的本子。',
 reef_door:'带盐仓的铜钥匙，到南礁打开储藏室的门。',
 crowbar:'到储藏室里拿撬棍，铜钥匙记得带上。',
 brace:'先回白墙港的船架。把船加固好，再往黑岬走。',
 scout:'走没风的那面山坡，能绕过看守。也可以直接走前哨。',
 bulkhead:'到坡下的机房，用撬棍撬开门。',
 pump:'调水泵把楼下的水抽掉。看看玻璃窗里有没有冒泡。',
 power:'带铜片和树脂油去机房，把灯接上。',
 zhou:'下到机房找老周。阿棠的信可以拿给他看。',
 west_book:'去长风岛看交班本。上面写着风标哪一面朝北。',
 west_vane:'照交班本调风标。旗子的影子要落在石阶上。',
 east_staff:'到雾岭岛南岸，看旧漆线比贝壳那圈高多少。',
 east_drum:'先按水位把尺子调好，再让钟完整地响两次。',
 aligned:'拿着齿轮匣回初望屿，让西边的灯和东边的钟隔开。',
 plate:'去北岬看看主灯旁的维修说明。',
 forge:'把石头、灰泥和固定销带到北岬，修好锻修台。',
 optics:'到主灯旁装光学台。镜座要在这儿做。',
 relay:'带两片铜，到主灯旁把线接回去。',
 mount:'把做好的镜座拿到主灯底下装好。',
 aim_harbor:'先去港口，把港灯对准主塔。',
 aim_ridge:'再去山上，把山灯也对准主塔。',
 tang_reply:'把改过的海图带到盐叶岛，给阿棠看。',
 shen_reply:'回白墙港试灯，看看南礁有没有闪灯回应。',
 ending:'去主灯的控制台，决定发哪个信号。',
};
const chapterGoals=['赶上渡船，找写信的人','在港口过夜，找出撞礁的是哪条船','找到当晚改灯的人','去盐叶岛，把盐场的人带出来','潜到水下站，查清梅拉关了哪盏灯','从沉船带回船长留下的记录','拿到失踪者名单，活着离开黑岬','确认哪条航道能走','让船安全进港，决定今后谁来守灯'];
const viewName={当前:'当前任务',记录:'任务记录',探索:'探索笔记'};

function disclosure(label,body){
 const node=element('details');
 node.append(element('summary',label));
 if(body)node.append(element('p',body));
 return node;
}

export function renderTasks(book){
 const g=book.game,s=g.state,target=s.target;
 const crisis=g.ferryCrisis,detained=s.detention?.phase==='held';
 const guide=crisis||detained?null:g.opening;
 const mapPoint=guide?guide.site:crisis?.crate||g.navigation?.next||g.taskSite;
 const current=guide?.title||(detained?'离开机房的小房间':crisis?'帮渡船靠岸':target?.name||'主线做完了');
 if(book.taskStep!==s.step){book.taskPage='当前';book.taskStep=s.step;}
 const layout=element('section',null,'tc-manager tc-tasks');
 const count=element('span',target?chapterGoals[target.chapter]:'自由探索','tc-manager-meta');
 const tabs=filters(book,Object.keys(viewName).map(id=>({id,label:viewName[id]})),id=>{book.taskPage=id;draw();});
 const content=element('div');
 layout.append(title('任务',count),tabs,content);book.body.append(layout);
 function draw(){
  const page=book.taskPage||'当前';showFilter(tabs,page);content.replaceChildren();
  if(page==='记录'){
   if(!s.journal.length){content.append(element('p','做完任务或读到线索后，会记在这里。','tc-manager-empty'));return;}
   const entries=element('div',null,'tc-task-history');
   const older=s.journal.length>6?disclosure('更早的 '+(s.journal.length-6)+' 条记录'):null;
   for(const [i,entry] of s.journal.slice().reverse().entries()){
    const row=disclosure(entry.title,entry.text);row.open=i===0;
    (i<6?entries:older).append(row);
   }
   if(older)entries.append(older);
   content.append(entries);return;
  }
  if(page==='探索'){
   const found=fieldJournal(s);
   if(!found.length){content.append(element('p','在岛上发现的线索会记在这里。','tc-manager-empty'));return;}
   const list=element('ul',null,'tc-task-notes');
   for(const note of found)list.append(element('li',note));
   content.append(list);return;
  }
  const grid=element('div',null,'tc-task-layout');
  const main=element('article',null,'tc-task-card');
  const head=element('div',null,'tc-task-hero');
  const chapter=target?.chapter??8;
  const scene=target?.id==='brace'?'harbor':chapter===3&&target.x>500?'salt':['cove','harbor','hut','harbor','reef','wreck','engine','cove','harbor'][chapter];
  head.append(fieldImage(scene,'','tc-task-photo'));
  const caption=element('div',null,'tc-task-caption');
  caption.append(element('small',guide&&s.lesson?'新手任务':target?chapters[chapter]:'自由探索'),element('h3',current));
  head.append(caption);main.append(head);
  const info=element('div',null,'tc-task-info');
  const where=g.hint();
  if(guide?.tab){
   const label=guide.tab==='行囊'?'打开背包':guide.tab==='制作'?'去制作':'去建造';
   const go=book.btn(label,()=>{
    if(guide.item){book.packQuery='';book.packGroup='全部';book.packSelection=guide.item;book.packExpanded=true;book.open('行囊');}
    else book.focusPlan(guide.tab,guide.recipe||guide.piece);
   });
   go.className='tc-primary';
   info.append(go);
  }else{
   const action=target?.id==='tang'&&s.saltRescue?'盐工已经出来了。回阿棠身边，听她把话说完。':detained||crisis?where:guide?(target?.id==='wreck'?prompts.wreck:'跟着标记走。'):prompts[target?.id]||'';
   if(action)info.append(element('p',action));
   if(mapPoint){
    const p=g.app.player.position,d=Math.round(Math.hypot(p.x-mapPoint.x,p.z-mapPoint.z));
    const terrain=element('div',null,'tc-task-direction');
    terrain.append(glyph('compass'),element('span',!guide&&!detained&&!crisis&&where?where:'距离 '+d+' 米'));
    info.append(terrain);
    const locate=book.btn('在海图上看',()=>{book.taskMap=mapPoint;book.open('海图');});
    locate.className='tc-primary';info.append(locate);
   }else if(!action)info.append(element('p','还可以去别的岛、钓鱼，或者整理营地。'));
  }
  main.append(info);grid.append(main);
  const aside=element('aside',null,'tc-task-aside');
  const requirements=g.departureNeeds();
  if(requirements.length&&!detained&&!crisis&&!guide){
   const section=element('section',null,'tc-task-checklist');
   section.append(element('h3','出发前带上'));
   const list=element('ul',null,'tc-detail-materials');
   for(const {id,name,have,want,station} of requirements){
    const row=element('li');row.dataset.missing=String(have<want);
    const label=element('span',name);
    if(station)label.append(element('small',station));
    row.append(itemImage(id),label,element('small',have+' / '+want));
    const recipe=recipeList.find(r=>r.out===id&&r.tier<=s.tier);
    if(have<want&&recipe)row.append(book.btn('制作',()=>book.focusPlan('制作',recipe.id)));
    list.append(row);
   }
   section.append(list);aside.append(section);
  }
  if(target&&!guide){
   const inChapter=route.filter(step=>step.chapter===chapter&&!(s.borrowedBoat&&['keel','planks','seams','launch'].includes(step.id)));
   const done=inChapter.findIndex(step=>step.id===target.id);
   const section=element('section',null,'tc-task-progress'),header=element('div',null,'tc-task-progress-title');
   header.append(element('h3','本章进度'),element('small',done+' / '+inChapter.length));
   const bar=element('progress');bar.value=done;bar.max=inChapter.length;bar.setAttribute('aria-label','本章已完成的任务');
   const list=element('ol');
   for(const [i,step] of inChapter.entries()){
    if(i<done-3||i>done+1)continue;
    const li=element('li');li.dataset.current=String(i===done);
    if(i===done)li.setAttribute('aria-current','step');
    li.append(glyph(i===done?'compass':i<done?'check':'chevron-right'),element('span',step.name));
    list.append(li);
   }
   section.append(header,bar,list);aside.append(section);
  }
  if(s.journal.length){
   const preview=element('section',null,'tc-task-recent');
   preview.append(element('h3','刚记下的事'),element('strong',s.journal.at(-1).title));
   preview.append(book.btn('看任务记录',()=>{book.taskPage='记录';draw();tabs.querySelector('[aria-pressed=true]')?.focus();}));
   aside.append(preview);
  }
  if(aside.children.length)grid.append(aside);else grid.classList.add('tc-task-single');
  content.append(grid);
 }
 draw();
}
