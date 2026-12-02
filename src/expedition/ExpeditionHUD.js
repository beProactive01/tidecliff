import {fieldWeapon} from './Weapons.js';
import {Vector3} from '../engine/index.js';
import {itemImage} from './Pack.js';
import {icon} from '../ui/icons.js';
import {names} from './Voyage.js';
import {chapters} from './Route.js';

const bearings=['北','东北','东','东南','南','西南','西','西北'];
const shortcuts=[['KeyJ','日志','任务'],['KeyB','行囊','背包'],['KeyK','制作','制作'],['KeyM','海图','海图']];
const objectiveIcons={light:'lantern',relay:'lantern',person:'walk',mail:'journal',book:'journal',staff:'gauge',vane:'wind',water:'droplet',bench:'hammer',wheel:'sliders',ferry:'boat',locker:'satchel'};

function element(tag,cls,text){
 const node=document.createElement(tag);
 node.className=cls;
 if(text)node.textContent=text;
 return node;
}

function keyLabel(game,code){
 const bindings=game.state.options?.bindings||{};
 return (Object.keys(bindings).find(key=>bindings[key]===code)||code).replace(/^Key|^Digit/,'').replace('ShiftLeft','Shift');
}

function setText(node,text){
 if(node.textContent!==text)node.textContent=text;
}

function meter(parent,id,label){
 const row=element('div','tc-meter tc-'+id);
 const name=element('span','tc-label',label);
 const track=element('span','tc-track');
 const fill=element('i','tc-fill');
 const value=element('b','tc-value');
 track.append(fill);row.append(name,track,value);parent.append(row);
 row.setAttribute('role','meter');row.setAttribute('aria-label',label);
 row.setAttribute('aria-valuemin','0');row.setAttribute('aria-valuemax','100');
 return (raw,show=true)=>{
  row.hidden=!show;
  if(!show)return;
  const n=Math.max(0,Math.min(100,Math.ceil(raw)));
  if(value.textContent===String(n))return;
  value.textContent=String(n);fill.style.transform='scaleX('+n/100+')';
  row.setAttribute('aria-valuenow',String(n));row.classList.toggle('tc-low',n<=25);
 };
}

export class ExpeditionHUD{
 constructor(game,open){
  this.game=game;
  this.touch=matchMedia('(pointer:coarse)');
  const root=this.root=element('aside','tc-hud');root.hidden=true;
  const quest=this.quest=element('section','tc-quest');
  const mark=this.mark=element('span','tc-route-mark');mark.innerHTML=icon('compass');
  const chapter=this.chapter=element('small','tc-chapter');
  const goal=this.goal=element('strong','tc-goal');
  const bearing=this.bearing=element('span','tc-bearing');
  this.forage=element('span','tc-bearing tc-forage');
  quest.append(mark,chapter,goal,bearing,this.forage);
  this.guideImage=itemImage('driftwood');mark.append(this.guideImage);this.guideImage.hidden=true;
  this.pin=element('div','tc-guide-pin');this.pin.hidden=true;
  this.pinImage=itemImage('driftwood');this.pinRange=element('small','');this.pin.append(this.pinImage,this.pinRange);
  this.objectivePin=element('div','tc-guide-pin tc-sea-pin');this.objectivePin.hidden=true;
  this.objectiveIcon=element('span','');this.objectiveRange=element('small','');
  this.objectivePin.append(this.objectiveIcon,this.objectiveRange);
  this.crisisPins=[['crate','补给箱','anchor'],['signal','高岸铃','bolt']].map(([key,label,glyph])=>{
   const pin=element('div','tc-guide-pin tc-sea-pin tc-ferry-pin tc-ferry-'+key);
   const badge=element('span','');badge.innerHTML=icon(glyph);
   pin.append(badge,element('small','',label));pin.hidden=true;
   return {pin,key};
  });
  this.projected=new Vector3();this.lookDirection=new Vector3();
  const vitals=element('section','tc-vitals');
  vitals.setAttribute('aria-label','生存状态');
  this.health=meter(vitals,'health','生命');this.stamina=meter(vitals,'stamina','体力');
  this.air=meter(vitals,'air','氧气');this.hull=meter(vitals,'hull','船况');
  this.combat=element('section','tc-combat');
  this.enemyName=element('strong','');
  this.combat.append(this.enemyName);
  this.enemyHealth=meter(this.combat,'enemy','对手生命');
  this.combat.hidden=true;
  this.combatSight=element('div','tc-combat-sight');this.combatSight.hidden=true;
  this.damageTint=element('div','tc-combat-damage');
  const supplies=element('div','tc-supplies');
  this.water=element('span','');this.food=element('span','');this.condition=element('span','tc-condition');
  this.depth=element('b','tc-wetted');
  supplies.append(this.water,this.food,this.condition,this.depth);vitals.append(supplies);
  const quick=element('div','tc-quick-supplies');
  this.consumables=[['Digit1','berries','吃浆果'],['Digit2','boiled_water','喝水']].map(([code,item,label])=>{
   const button=element('button',''),key=element('kbd',''),count=element('small','');
   button.type='button';button.onclick=()=>game.controls.tap(code);
   button.append(key,document.createTextNode(label),count);quick.append(button);
   return {button,key,count,code,item};
  });
  vitals.append(quick);
  const action=this.action=element('div','tc-action');action.hidden=true;
  const line=this.command=element('button','tc-command');line.type='button';
  let pointer=null,skipClick=false;
  line.onpointerdown=e=>{
   if(e.button!==0||pointer!==null)return;
   skipClick=!game.plan&&game.collectionTime(game.nearest)>0;
   if(!skipClick)return;
   e.preventDefault();
   line.setPointerCapture(e.pointerId);
   pointer=e.pointerId;
   game.controls.event('KeyE',true);
  };
  line.onpointerup=line.onpointercancel=line.onlostpointercapture=e=>{
   if(pointer!==e.pointerId)return;
   pointer=null;
   game.controls.event('KeyE',false);
  };
  line.onclick=e=>{
   if(!e.detail||!skipClick)game.controls.tap('KeyE');
   skipClick=false;
  };
  this.key=element('kbd','');this.verb=element('strong','');line.append(this.key,this.verb);
  const progress=this.collectionProgress=element('progress','tc-collection-progress');
  progress.max=1;progress.hidden=true;progress.setAttribute('aria-label','采集进度');
  this.extra=element('small','tc-extra');
  this.touchActions=element('div','tc-actions-touch');
  const extraAction=(text,code)=>{
   const b=element('button','',text);b.type='button';b.onclick=()=>game.controls.tap(code);
   this.touchActions.append(b);return b;
  };
  this.rotate=extraAction('旋转','KeyT');this.cancel=extraAction('取消','KeyX');
  action.append(line,progress,this.extra,this.touchActions);
  this.message=element('div','tc-msg');this.message.setAttribute('role','status');
  const dock=element('nav','tc-shortcuts');dock.setAttribute('aria-label','随身菜单');
  this.shortcutKeys=shortcuts.map(([code,name,label])=>{
   const b=element('button',''),key=element('kbd','');
   b.type='button';b.append(key,document.createTextNode(label));b.onclick=()=>open(name);dock.append(b);
   return {code,key};
  });
  root.append(this.damageTint,this.pin,this.objectivePin,...this.crisisPins.map(({pin})=>pin),quest,vitals,this.combat,this.combatSight,action,this.message,dock);document.body.append(root);
 }
 follow(){
  if(this.root.hidden)return;
  const {collection,nearest,state}=this.game;
  const {encounter}=this.game;
  this.combatSight.hidden=!(encounter.target?.canFight||(!encounter.point&&fieldWeapon(this.game)?.kind==='ranged'));
  this.combatSight.classList.toggle('tc-combat-contact',encounter.hitFlash>0);
  this.damageTint.style.opacity=String(encounter.hurtFlash*(state.options?.steady?1.1:2.6));
  const show=!!collection&&nearest?.id===collection.id;
  this.collectionProgress.hidden=!show;
  if(show){
   const hits=state.harvest?.[nearest.id]?.hits??0;
   this.collectionProgress.value=(hits+collection.elapsed/collection.duration)/(nearest.hits??1);
  }
  const {camera}=this.game.app;
  if(!this.pin.hidden)this.projectPin(this.pin,this.guide.site,camera);
  if(!this.objectivePin.hidden)this.projectPin(this.objectivePin,this.objectiveSite,camera,this.objectiveSite.kind==='light'?3:.9);
  for(const {pin,key} of this.crisisPins)if(!pin.hidden)this.projectPin(pin,this.crisis[key],camera);
 }
 projectPin(pin,site,camera,above=.9){
  const v=this.projected.set(site.x,site.y+above,site.z).project(camera);
  const dx=site.x-camera.position.x,dz=site.z-camera.position.z;
  const look=camera.getWorldDirection(this.lookDirection);
  const angle=Math.atan2(dx*-look.z+dz*look.x,dx*look.x+dz*look.z);
  const behind=Math.abs(angle)>Math.PI/2;
  const side=100*24/window.innerWidth,top=100*62/window.innerHeight;
  const x=behind?(angle>0?100-side:side):Math.max(side,Math.min(100-side,50+v.x*50));
  const y=behind?50:Math.max(top,Math.min(99,50-v.y*50));
  pin.style.left=x+'%';pin.style.top=y+'%';
 }
 refresh(){
  const g=this.game,s=g.state,player=g.app.player,p=s.target;
  const enemy=g.encounter.target,held=s.detention?.phase==='held';
  this.combat.hidden=!enemy;
  if(enemy){
   setText(this.enemyName,enemy.name);
   this.enemyHealth(enemy.hp,enemy.canFight);
  }
  const aboard=player.mode==='boat'||player.mode==='deck';
  const depth=(g.app.cameraWaterHeight??0)-g.app.camera.position.y;
  setText(this.depth,player.mode==='swim'&&depth>.3?depth.toFixed(1)+' m':'');
  this.health(s.health);this.stamina(s.stamina);
  this.air(s.air,(player.mode==='swim'&&depth>.22)||s.air<99);this.hull(s.hull??100,aboard);
  setText(this.water,'饮水 '+Math.ceil(s.water));setText(this.food,'饱食 '+Math.ceil(s.food));
  for(const {button,key,count,code,item} of this.consumables){
   const n=s.bag[item]||0;button.disabled=n===0;
   setText(key,keyLabel(g,code));setText(count,'×'+n);
  }
  this.water.classList.toggle('tc-low',s.water<=25);this.food.classList.toggle('tc-low',s.food<=25);
  setText(this.condition,[s.wet>45?'衣湿':'',s.warmth<18?'风寒':''].filter(Boolean).join(' · '));
  const crisis=this.crisis=g.ferryCrisis;
  this.quest.classList.toggle('tc-ferry-alert',!!crisis);
  for(const {pin} of this.crisisPins)pin.hidden=!crisis;
  const guide=this.guide=crisis||held?null:g.opening;
  this.guideImage.hidden=!guide;this.mark.classList.toggle('tc-guiding',!!guide);
  if(guide&&this.guideArt!==guide.art){
   this.guideArt=guide.art;this.guideImage.src=this.pinImage.src=itemImage(guide.art).src;
  }
  this.pin.hidden=!guide?.site||!!g.encounter.point||!!g.plan;
  if(!this.pin.hidden){
   const d=Math.round(Math.hypot(guide.site.x-player.position.x,guide.site.z-player.position.z));
   setText(this.pinRange,d+' 米');
  }
  setText(this.chapter,crisis?'缆绳断裂 · '+crisis.seconds+' 秒':guide&&s.lesson?'新手开局':p?chapters[p.chapter]:'群岛航海日志');
  setText(this.goal,s.passage?'开船去'+s.passage.end.name:held?'离开机房的小房间':crisis?'渡船遇险':g.encounter.point?.saltRescue?'把野猪从人群边上引开，或赶跑它':guide?.title||(p?.id==='tang'&&s.saltRescue?'回去找阿棠拿信':p?p.name:s.ending==='stay'?'守灯之后':'回信之后'));
  let direction='';
  const nav=g.navigation;
  const target=this.objectiveSite=guide||crisis?null:nav?.next||g.taskSite;
  this.objectivePin.hidden=!target||!!g.plan||!!g.encounter.point;
  if(!this.objectivePin.hidden){
   const glyph=objectiveIcons[target.kind]||'compass';
   if(this.objectiveGlyph!==glyph){this.objectiveGlyph=glyph;this.objectiveIcon.innerHTML=icon(glyph);}
   this.objectivePin.setAttribute('aria-label',target.name);
   const from=nav?.aboard?g.app.boatCtl.position:player.position;
   setText(this.objectiveRange,Math.round(Math.hypot(target.x-from.x,target.z-from.z))+' 米');
  }
  this.follow();
  if(nav&&!guide&&!crisis)direction=nav.next.name;
  if(guide?.site?.id==='wreck'&&s.lesson&&!s.has('wreck')&&!this.touch.matches)
   direction=['KeyW','KeyA','KeyS','KeyD'].map(k=>keyLabel(g,k)).join('')+' 移动 · 鼠标环顾';
  if(guide?.tab&&!g.plan){
   const name=guide.tab==='行囊'?'背包':guide.tab;
   const code=guide.tab==='制作'?'KeyK':'KeyB';
   direction=guide.hotkey&&!this.touch.matches?'按 '+keyLabel(g,guide.hotkey):
    guide.tab==='建造'?(this.touch.matches?'背包':keyLabel(g,code))+' → 建造':this.touch.matches?name:'按 '+keyLabel(g,code)+' 打开'+name;
  }
  setText(this.bearing,s.passage?(this.touch.matches?'摇杆开船':keyLabel(g,'KeyW')+' 前进 · '+keyLabel(g,'KeyA')+'/'+keyLabel(g,'KeyD')+' 转向'):held?'找到走廊一侧的铁门':crisis?'下水捞箱子，或上高处摇铃':direction);
  const nearest=g.nearest,plan=g.plan;
  const resource=nearest?.kind==='harvest'||nearest?.kind==='gather';
  let nearby=null,range=26;
  if(!s.passage&&!held&&!crisis&&!guide&&!resource&&!plan&&!aboard&&!g.encounter.point){
   for(const site of g.resourceSites||[]){
    const d=Math.hypot(site.x-player.position.x,site.z-player.position.z);
    if(d<range&&Math.abs(site.y-player.position.y)<7&&!s.resourceStatus(site)){range=d;nearby=site;}
   }
  }
  this.forage.hidden=!nearby;
  if(nearby){
   const dir=bearings[(Math.round(Math.atan2(nearby.x-player.position.x,player.position.z-nearby.z)/(Math.PI/4))+8)%8];
   setText(this.forage,'可采：'+(names[Object.keys(nearby.gift)[0]]||nearby.name)+' · '+dir+' '+Math.ceil(range)+' 米');
  }
  this.action.hidden=!(nearest||plan)||!!g.encounter.point;
  if(!this.action.hidden){
   this.key.hidden=!!(plan&&g.placementMessage);
   this.command.disabled=this.key.hidden;
   this.rotate.hidden=this.cancel.hidden=!plan;
   const collecting=!plan&&g.collectionTime(nearest)>0;
   const key=this.touch.matches?(collecting?'长按':'点按'):collecting?'长按 '+keyLabel(g,'KeyE'):keyLabel(g,'KeyE');
   setText(this.key,key);
   setText(this.verb,plan?(g.placementMessage||'放置 '+plan.name):nearest.kind==='gather'?'采集 · '+nearest.name:nearest.name);
   const rotate=keyLabel(g,'KeyT');
   const yieldHint=resource?[s.resourceStatus(nearest),Object.keys(nearest.gift).map(k=>names[k]||k).join('、')].filter(Boolean).join(' · '):'';
   setText(this.extra,plan&&!this.touch.matches?rotate+' 旋转　Shift+'+rotate+' 微调　'+keyLabel(g,'KeyX')+' 取消':yieldHint);
  }
  for(const {code,key} of this.shortcutKeys)setText(key,keyLabel(g,code));
 }
}
