import {renderPack,fieldImage} from './Pack.js';
import {ExpeditionHUD} from './ExpeditionHUD.js';
import {renderTasks} from './Tasks.js';
import {renderWorkshop} from './Workshop.js';
import {element as el,glyph as symbol,tabNames} from './Panels.js';
import {route} from './Route.js';
import {pieces,recipeList,names,stations,format} from './Voyage.js';
import {openChart} from './Chart.js';
import './book.css';
import './manager.css';
const tabs={日志:'journal',行囊:'satchel',制作:'hammer',建造:'layers',海图:'compass',设置:'sliders',操作:'sliders'};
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
 feedback(t){
  if(!t)return;
  if(this.status){this.status.textContent=t;return;}
  this.msg.textContent=t;this.until=performance.now()+5500;
 }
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
  const repeat=!body&&tab===this.tab;
  const scroll=repeat?this.body.scrollTop:0;
  const listScroll=repeat?this.body.querySelector('.tc-manager-list')?.scrollTop||0:0;
  const actionId=repeat?document.activeElement?.dataset.craft||document.activeElement?.dataset.useItem:null;
  this.render(tab,body);
  this.body.scrollTop=scroll;
  const list=this.body.querySelector('.tc-manager-list');
  if(list)list.scrollTop=listScroll;
  const action=actionId&&[...this.body.querySelectorAll('[data-craft],[data-use-item]')].find(b=>b.dataset.craft===actionId||b.dataset.useItem===actionId);
  const selection=list?.querySelector('[aria-pressed="true"]');
  const bodyAction=body&&this.body.querySelector('button:not(:disabled)');
  const focus=[action,selection,bodyAction,this.body.querySelector('.tc-detail-back'),this.panel.querySelector('[aria-current]'),this.panel.querySelector('.tc-back')]
   .find(node=>node?.getClientRects().length);
  focus?.focus({preventScroll:true});
 }
 render(tab,body){
  this.endChart?.();this.endChart=null;
  this.tab=tab;this.panel.classList.toggle('tc-wide-panel',!body&&['日志','行囊','制作'].includes(tab));this.panel.replaceChildren();this.panel.hidden=false;this.hud.hidden=true;this.msg.textContent='';
  this.game.app.input.enabled=false;this.game.app.input.keys.clear();this.game.app.input.pressed.clear();if(document.pointerLockElement)document.exitPointerLock();
  this.panel.setAttribute('role','dialog');this.panel.setAttribute('aria-modal','true');this.panel.setAttribute('aria-label',tabNames[tab]||tab);
  const guide=this.game.opening;
  const binding=el('header',null,'tc-binding'),nav=el('nav');nav.setAttribute('aria-label','随身菜单');
  for(const [name,mark] of Object.entries(tabs)){
   const b=this.btn('',()=>this.open(name));b.dataset.menu=name;b.append(symbol(mark),el('span',tabNames[name]||name));
   if(name===this.tab)b.setAttribute('aria-label',tabNames[name]||name);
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
  if(tab==='日志'){renderTasks(this);return;}
  if(tab==='行囊'){renderPack(this);return;}
  if(tab==='制作'){renderWorkshop(this);return;}
  this.body.append(fieldImage('hut','','tc-field-cover'),el('h2','建造'),el('p','已找到 '+pieces.filter(p=>p.tier<=s.tier).length+' / '+pieces.length+' 张图纸','tc-meta'));
  const groups={'全部':null,'居住照明':['B01','B02','B04','B06','B07','B08','B33','B35','B37','B38'],'结构':['B03','B10','B11','B12','B13','B14','B15','B16','B17','B18','B19'],'交通':['B24','B25','B26','B27','B28','B29','B30','B31','B32','B39'],'加工储藏':['B05','B09','B20','B21','B22','B23','B34','B36','B40']};
  {const bar=el('div',null,'tc-filters');for(const name of Object.keys(groups)){const choice=this.btn(name,()=>{this.filter=name;this.open(tab);});choice.classList.toggle('active',name===(this.filter||'全部'));bar.append(choice);}this.body.append(bar);}
  const grid=el('div',null,'tc-recipes');this.body.append(grid);
  for(const r of pieces.slice().sort((a,b)=>a.tier-b.tier)){
   if(groups[this.filter]&&!groups[this.filter].includes(r.id))continue;
   const locked=r.tier>s.tier;
   const b=this.btn('',()=>{
    if(!s.enough(r.cost)){this.shortage(tab,r);return;}
    g.moving=null;g.plan=r;g.rotation=g.app.player.yaw;this.close();
   });
   b.dataset.piece=r.id;
   b.append(el('strong',r.name));
   const needs=el('small',null,'tc-recipe-needs');
   for(const [item,required] of Object.entries(r.cost||{})){
    const have=s.bag[item]||0;
    needs.append(el('span',(names[item]||item)+' '+have+'/'+required,have<required?'tc-missing':''));
   }
   b.append(needs);
   if(locked){
    b.disabled=true;
    const milestone=route.find(point=>point.tier===r.tier);
    b.append(el('small','解锁线索 · '+milestone.name,'tc-blueprint-clue'));
   }
   if(guide?.piece===r.id)b.classList.add('tc-guide-choice');
   grid.append(b);
  }
 }
 focusPlan(tab,id){
  if(tab==='制作'){
   this.craftQuery='';this.recipeSelection=id;this.craftExpanded=true;this.craftGuide=this.game.opening?.recipe;
   this.craftFilter=(recipeList.find(r=>r.id===id)?.tier??0)>this.game.state.tier?'未解锁':'全部';
  }else this.filter='全部';
  this.open(tab);
  const card=this.body.querySelector(tab==='制作'?'[data-recipe="'+id+'"]':'[data-piece="'+id+'"]');
  if(card?.getClientRects().length){card.focus({preventScroll:true});card.scrollIntoView({block:'nearest'});}
 }
 shortage(tab,r,shortages){
  const g=this.game,s=g.state;
  const missing=shortages||Object.entries(r.cost).map(([id,n])=>[id,n-(s.bag[id]||0)]).filter(([,n])=>n>0);
  if(!shortages&&r.id==='R07'&&!s.bag.clay_bowl)missing.push(['clay_bowl',1]);
  this.open(tab,body=>{
   body.append(el('h2',r.name||names[r.out]),el('p','还需准备','tc-meta'));
   for(const [id,needed] of missing){
    const group=el('section');
    group.append(el('h3',names[id]+' ×'+needed+(id==='clay_bowl'&&r.id==='R07'?'（用后保留）':'')));
    const site=s.sourceFor(id,g.resourceSites,g.app.player.position);
    if(site){
     const d=Math.round(Math.hypot(site.x-g.app.player.position.x,site.z-g.app.player.position.z));
     const state=s.resourceStatus(site)||'可采';
     const locate=this.btn('海图 · '+site.name+' · '+d+' 米 · '+state,()=>{
      this.recipeMap={site,item:id,tab,plan:r,shortages};this.open('海图');
     });
     group.append(locate);
    }
    const recipes=recipeList.filter(other=>other.id!==r.id&&other.tier<=s.tier).map(other=>s.recipeFor(other)).filter(other=>other.out===id);
    for(const other of recipes)group.append(this.btn(stations[other.at]+'制作 · '+format(other.cost),()=>this.focusPlan('制作',other.id)));
    if(id==='fish_raw'){
     if(g.app.game.state.inventory.length)group.append(this.btn('去背包处理鱼',()=>{this.packGroup='渔获';this.packQuery='';this.packExpanded=false;this.open('行囊');}));
     else group.append(el('p','钓到鱼后，打开背包就能处理成生鱼肉。','tc-meta'));
     if(r.id==='R14')group.append(el('p','腐坏的食物也能用来做鱼饵。','tc-meta'));
    }else if(!site&&!recipes.length)group.append(el('p','去别处找找。海图上还没记下这种材料。','tc-meta'));
    body.append(group);
   }
   body.append(this.btn('返回'+tab,()=>this.focusPlan(tab,r.id)));
  });
 }
 dialog(title,result,onPick){
  this.open('现场',box=>{box.append(el('h2',title),el('p',result.question||result.text));
   if(result.choices)result.choices.forEach((c,i)=>box.append(this.btn(c,()=>onPick(i))));
   else box.append(this.btn('继续',()=>this.close()));
  });
 }
}
