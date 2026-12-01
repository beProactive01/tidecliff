import {renderPack,fieldImage,itemImage} from './Pack.js';
import {ExpeditionHUD} from './ExpeditionHUD.js';
import {fieldJournal} from './CoastalSurvey.js';
import {icon} from '../ui/icons.js';
import {chapters,route} from './Route.js';
import {pieces,recipeList,names,stations,format} from './Voyage.js';
import {openChart} from './Chart.js';
import './book.css';
function el(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
const tabs={海图:'compass',日志:'journal',行囊:'satchel',制作:'hammer',建造:'layers',操作:'sliders',设置:'sliders'};
function symbol(name){const span=el('span',null,'tc-symbol');span.innerHTML=icon(name);return span;}
function disclosure(title,text){
 const entry=el('details'),summary=el('summary',title);entry.append(summary);
 if(text)entry.append(el('p',text));return entry;
}
export class Book{
 constructor(game){
  this.game=game;this.overlay=new ExpeditionHUD(game,tab=>this.open(tab));
  this.hud=this.overlay.root;this.msg=this.overlay.message;
  this.panel=el('section',null,'tc-panel');document.body.append(this.panel);this.panel.hidden=true;
  this.panel.addEventListener('keydown',event=>{
   if(event.key!=='Tab')return;
   const stops=[...this.panel.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary,a[href]')].filter(node=>node.getClientRects().length);
   const first=stops[0],last=stops.at(-1);
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  });
  this.filter='';this.tab='';
 }
 feedback(t){this.msg.textContent=t;this.until=performance.now()+5500;if(this.status)this.status.textContent=t;}
 refresh(){
  const g=this.game;
  this.hud.hidden=!g.active||!!this.tab||!!g.app.ui?.ui.photoMode;
  if(!this.hud.hidden)this.overlay.refresh();
  if(performance.now()>this.until)this.msg.textContent='';
 }
 close(lock=true){this.endChart?.();this.endChart=null;this.tab='';this.panel.hidden=true;this.status=null;this.game.app.input.enabled=true;this.game.app.input.pressed.clear();if(lock&&!matchMedia('(pointer:coarse)').matches)this.game.app.input.requestLock();this.refresh();}
 btn(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b;}
 open(tab,body){
  if(tab==='建造'&&this.game.opening?.piece&&this.tab!==tab)this.filter='全部';
  const scroll=!body&&tab===this.tab?this.body.scrollTop:0;
  const inPack=tab===this.tab&&tab==='行囊';
  const pocketScroll=inPack?this.body.querySelector('.tc-pack-scroll')?.scrollTop||0:0;
  this.render(tab,body);
  this.body.scrollTop=scroll;
  if(inPack)this.body.querySelector('.tc-pack-scroll').scrollTop=pocketScroll;
  const focus=inPack&&this.body.querySelector('.tc-slot[aria-pressed="true"]');
  const action=body&&this.body.querySelector('button:not(:disabled)');
  (focus||action||this.panel.querySelector('[aria-current]')||this.panel.querySelector('.tc-back')).focus({preventScroll:true});
 }
 render(tab,body){
  this.endChart?.();this.endChart=null;
  this.tab=tab;this.panel.replaceChildren();this.panel.hidden=false;this.hud.hidden=true;
  this.game.app.input.enabled=false;this.game.app.input.keys.clear();this.game.app.input.pressed.clear();if(document.pointerLockElement)document.exitPointerLock();
  this.panel.setAttribute('role','dialog');this.panel.setAttribute('aria-modal','true');this.panel.setAttribute('aria-label',tab);
  const guide=this.game.opening;
  const binding=el('header',null,'tc-binding'),nav=el('nav');nav.setAttribute('aria-label','随身菜单');
  for(const [name,mark] of Object.entries(tabs)){
   const b=this.btn('',()=>this.open(name));b.append(symbol(mark),document.createTextNode(name));
   if(guide?.tab===name&&tab!==name)b.classList.add('tc-guide-choice');
   if(tab===name)b.setAttribute('aria-current','page');nav.append(b);
  }
  const close=this.btn('',()=>this.close());close.className='tc-back';close.setAttribute('aria-label','返回游戏');
  close.append(symbol('close'),el('span','返回游戏'));binding.append(nav,close);this.panel.append(binding);
  this.body=el('div',null,'tc-body');this.body.dataset.page=tab;this.panel.append(this.body);
  this.status=el('footer');this.status.setAttribute('role','status');this.panel.append(this.status);
  const active=nav.querySelector('[aria-current]');
  if(active)nav.scrollLeft=active.offsetLeft-(nav.clientWidth-active.clientWidth)/2;
  if(body){body(this.body);return;}
  const g=this.game,s=g.state;
  if(tab==='操作'){g.controls.menu(this.body);return;}
  if(tab==='设置'){g.controls.settings(this.body);return;}
  if(tab==='海图'){this.endChart=openChart(this);return;}
  if(tab==='日志'){this.journal();return;}
  if(tab==='行囊'){renderPack(this);return;}
  this.body.append(el('h2',tab==='制作'?'制作配方':'建造构件'));
  const availableStations=g.at();
  if(tab==='制作')this.body.append(el('p','可用工位　'+availableStations.map(k=>stations[k]).join('、'),'tc-meta'));
  const building=tab==='建造';
  if(building){
   this.body.prepend(fieldImage('hut','','tc-field-cover'));
   this.body.append(el('p','已解锁 '+pieces.filter(p=>p.tier<=s.tier).length+' / '+pieces.length+' 张图纸','tc-meta'));
  }
  const groups={'全部':null,'居住照明':['B01','B02','B04','B06','B07','B08','B33','B35','B37','B38'],'结构':['B03','B10','B11','B12','B13','B14','B15','B16','B17','B18','B19'],'交通':['B24','B25','B26','B27','B28','B29','B30','B31','B32','B39'],'加工储藏':['B05','B09','B20','B21','B22','B23','B34','B36','B40']};
  if(tab==='建造'){const bar=el('div',null,'tc-filters');for(const name of Object.keys(groups)){const choice=this.btn(name,()=>{this.filter=name;this.open(tab);});choice.classList.toggle('active',name===(this.filter||'全部'));bar.append(choice);}this.body.append(bar);}
  const grid=el('div',null,'tc-recipes');this.body.append(grid);
  for(const plan of building?pieces.slice().sort((a,b)=>a.tier-b.tier):recipeList){
   const r=building?plan:s.recipeFor(plan);
   if(tab==='建造'&&groups[this.filter]&&!groups[this.filter].includes(r.id))continue;
   const locked=r.tier>s.tier;
   if(!building&&locked)continue;
   const b=this.btn('',()=>{
    if(!s.enough(r.cost)||r.id==='R07'&&!s.bag.clay_bowl){this.shortage(tab,r);return;}
    if(tab==='建造'){g.moving=null;g.plan=r;g.rotation=g.app.player.yaw;this.close();return;}
    const before=s.bag[r.out]||0,msg=s.craft(r,g.at());
    if(guide?.recipe===r.id&&s.bag[r.out]>before)this.close();else this.open(tab);
    this.feedback(msg);g.save();
   });
   b.dataset[(tab==='制作'?'recipe':'piece')]=r.id;
   b.append(el('strong',r.name||names[r.out]+' ×'+r.n));
   const needs=el('small',null,'tc-recipe-needs');
   for(const [item,required] of Object.entries(r.cost||{})){
    const have=s.bag[item]||0;
    needs.append(el('span',(names[item]||item)+' '+have+'/'+required,have<required?'tc-missing':''));
   }
   b.append(needs);
   if(r.at&&r.at!=='hand'&&!availableStations.includes(r.at))b.append(el('small','需要'+stations[r.at],'tc-missing'));
   if(!building&&r.id==='R07'&&!s.bag.clay_bowl)b.append(el('small','需要陶钵','tc-missing'));
   if(locked){
    b.disabled=true;
    const milestone=route.find(point=>point.tier===r.tier);
    b.append(el('small','解锁线索 · '+milestone.name,'tc-blueprint-clue'));
   }
   if(tab==='制作'){b.classList.add('tc-recipe-art');b.prepend(itemImage(r.out));}
   if(guide?.recipe===r.id||guide?.piece===r.id)b.classList.add('tc-guide-choice');
   grid.append(b);
  }
 }
 focusPlan(tab,id){
  this.open(tab);
  const card=this.body.querySelector(tab==='制作'?'[data-recipe="'+id+'"]':'[data-piece="'+id+'"]');
  card?.focus({preventScroll:true});card?.scrollIntoView({block:'nearest'});
 }
 shortage(tab,r){
  const g=this.game,s=g.state;
  const missing=Object.entries(r.cost).filter(([id,n])=>(s.bag[id]||0)<n);
  if(r.id==='R07'&&!s.bag.clay_bowl)missing.push(['clay_bowl',1]);
  this.open(tab,body=>{
   body.append(el('h2',r.name||names[r.out]),el('p','还需准备','tc-meta'));
   for(const [id,n] of missing){
    const group=el('section'),needed=n-(s.bag[id]||0);
    group.append(el('h3',names[id]+' ×'+needed+(id==='clay_bowl'&&r.id==='R07'?'（用后保留）':'')));
    const site=s.sourceFor(id,g.resourceSites,g.app.player.position);
    if(site){
     const d=Math.round(Math.hypot(site.x-g.app.player.position.x,site.z-g.app.player.position.z));
     const state=s.resourceStatus(site)||'可采';
     const locate=this.btn('海图 · '+site.name+' · '+d+' 米 · '+state,()=>{
      this.recipeMap={site,item:id,tab,plan:r};this.open('海图');
     });
     group.append(locate);
    }
    const recipes=recipeList.filter(other=>other.id!==r.id&&other.tier<=s.tier).map(other=>s.recipeFor(other)).filter(other=>other.out===id);
    for(const other of recipes)group.append(this.btn(stations[other.at]+'制作 · '+format(other.cost),()=>this.focusPlan('制作',other.id)));
    if(id==='fish_raw'){
     if(g.app.game.state.inventory.length)group.append(this.btn('去行囊处理渔获',()=>{this.packGroup='渔获';this.open('行囊');}));
     else group.append(el('p','钓到鱼后，可在行囊里处理成生鱼肉。','tc-meta'));
     if(r.id==='R14')group.append(el('p','腐坏的食物也能用来做鱼饵。','tc-meta'));
    }else if(!site&&!recipes.length)group.append(el('p','已探索的海图上还没有这份材料的来源。','tc-meta'));
    body.append(group);
   }
   body.append(this.btn('返回'+tab,()=>this.focusPlan(tab,r.id)));
  });
 }
 journal(){
  const g=this.game,s=g.state;
  const guide=g.opening;
  if(guide&&s.lesson){
   const task=el('section',null,'tc-opening-note');task.append(itemImage(guide.art),el('h2',guide.title));
   if(guide.tab)task.append(this.btn(guide.tab,()=>this.open(guide.tab)));
   this.body.append(task);return;
  }
  const objective=el('section',null,'tc-objective');
  objective.append(el('small',s.target?chapters[s.target.chapter]:'航程终章'),el('h2',s.target?.name||'后日谈'));
  objective.append(el('p',g.hint(),'tc-location'));
  const checks=g.departureNeeds();
  if(checks.length){
   const packing=el('details',null,'tc-packing');packing.open=true;
   packing.append(el('summary','备料与工位'));
   const list=el('ul');
   for(const {name,have,want,station} of checks)list.append(el('li',name+' '+have+'/'+want+(station?' · '+station:''),have<want?'tc-missing':''));
   packing.append(list);objective.append(packing);
  }
  const point=g.navigation?.next||s.target;
  if(point){
   const p=g.app.player.position,dx=point.x-p.x,dz=point.z-p.z;
   if(Math.hypot(dx,dz)>1){
    const compass=el('div',null,'tc-bearing-dial');compass.setAttribute('aria-hidden','true');
    compass.style.setProperty('--bearing',Math.atan2(dx,-dz)+'rad');compass.append(el('span','北'),el('i'));
    objective.append(compass);
   }
  }
  const target=s.target,chapter=target?.chapter??8;
  const scene=chapter===3&&target.x>500?'salt':['cove','harbor','hut','harbor','reef','wreck','engine','cove','harbor'][chapter]||'cove';
  const photo=fieldImage(scene,'','tc-journal-photo');objective.prepend(photo);
  this.body.append(objective);
  if(s.journal.length){
   this.body.append(el('h3','航行记录'));
   const entries=el('div',null,'tc-entries');
   const archive=s.journal.length>3?disclosure('更早的记录（'+(s.journal.length-3)+'）'):null;
   for(const [i,j] of s.journal.slice().reverse().entries()){
    const entry=disclosure(j.title,j.text);entry.open=i===0;
    (i<3?entries:archive).append(entry);
   }
   if(archive){archive.className='tc-archive';entries.append(archive);}
   this.body.append(entries);
  }
  const leads=el('section',null,'tc-leads');leads.append(el('h3','探索线索'));
  const surveys=fieldJournal(s);
  if(surveys.length){const entry=disclosure('岛上踏查');for(const line of surveys)entry.append(el('p',line));leads.append(entry);}
  if(surveys.length)this.body.append(leads);
 }
 dialog(title,result,onPick){
  this.open('现场',box=>{box.append(el('h2',title),el('p',result.question||result.text));
   if(result.choices)result.choices.forEach((c,i)=>box.append(this.btn(c,()=>onPick(i))));
   else box.append(this.btn('收起',()=>this.close()));
  });
 }
}
