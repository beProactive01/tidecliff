import {islands} from './Archipelago.js';
import {names,format,supplyGift} from './Voyage.js';
import {itemImage} from './Pack.js';
import {reefCorrection} from './Pilotage.js';

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function primary(site){
 const items=Object.keys(site.gift);
 return site.tool?items.find(k=>k!=='cut_stone')||items[0]:items[0];
}

// A label may move to clear its neighbour. Its leader always ends at the actual site.
function placeLabel(x,y,w,h,W,H,occupied){
 let best,score=Infinity;
 for(let ring=0;ring<7;ring++){
  for(const direction of [1,-1,0])for(const side of [1,-1]){
   const left=clamp(x+(side>0?9:-w-9)+side*ring*6,4,W-w-4);
   const top=clamp(y-h/2+direction*(ring*(h+5)),4,H-h-4);
   let penalty=Math.hypot(left+w/2-x,top+h/2-y);
   for(const r of occupied){
    const dx=Math.min(left+w+4,r.left+r.w)-Math.max(left-4,r.left);
    const dy=Math.min(top+h+3,r.top+r.h)-Math.max(top-3,r.top);
    if(dx>0&&dy>0)penalty+=dx*dy*5;
   }
   if(penalty<score){best={left,top,w,h};score=penalty;}
  }
  if(score<w/2+ring*(h+5)+12)break;
 }
 occupied.push(best);return best;
}

export function openChart(book){
 const game=book.game,{state:s,app,resourceSites,art}=game,player=app.player.position;
 const lookup=book.recipeMap;book.recipeMap=null;
 const taskPoint=book.taskMap;book.taskMap=null;
 const nav=game.navigation;
 const draft=!!s.chartDraft&&s.target?.id==='reef_survey',corrected=s.has('reef_survey');
 const lesson=game.opening;
 const goal=taskPoint||(lesson?lesson.site:game.ferryCrisis?.crate||nav?.next||game.taskSite);
 const plottedCourse=draft||corrected;
 const bar=document.createElement('header');bar.className='tc-chart-bar';
 const title=document.createElement('h2');title.textContent='群岛海图';bar.append(title);
 const tools=document.createElement('div');tools.className='tc-chart-tools';bar.append(tools);
 const stage=document.createElement('div');stage.className='tc-chart-stage';
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','已探索的地形和位置');
 const layer=document.createElement('div');layer.className='tc-chart-pins';stage.append(canvas,layer);
 book.body.append(bar,stage);
 const ctx=canvas.getContext('2d'),cells=Object.keys(s.seen);
 const tiles=new Map(),pins=new Map();
 const found=resourceSites.filter(p=>s.explored(p.x,p.z));
 const sites=art.points.filter(p=>p.project||p.kind==='dock'||p.kind==='stone-seat');
 let frame=0,drag=null;
 book.zoom??=5;
 function framePoints(points){
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
  book.mapX=(left+right)/2;book.mapZ=(top+bottom)/2;
  book.zoom=clamp(Math.min((stage.clientWidth-80)/Math.max(65,right-left),(stage.clientHeight-80)/Math.max(65,bottom-top)),.18,7);
 }
 const brief=document.createElement('p');
 brief.className='tc-chart-brief';
 brief.textContent=lookup?'寻找'+names[lookup.item]+' · '+lookup.site.name:draft?'旧图画的航线会经过浅礁。把它改掉，船就能从外侧深水绕过去。':
  nav?'白墙港 → 盐叶岛｜下一站 '+nav.next.name:
  goal?'当前目标 · '+goal.name:corrected?'海图已改好。开船时沿蓝绿色的线走。':'';
 if(brief.textContent)bar.append(brief);
 if(lookup)tools.append(book.btn('返回材料',()=>book.shortage(lookup.tab,lookup.plan,lookup.shortages)));
 if(taskPoint)tools.append(book.btn('返回任务',()=>book.open('日志')));
 if(draft){
  const apply=book.btn('在图上标出浅礁',()=>game.correctChart());apply.dataset.chartCorrection='confirm';tools.append(apply);
 }else if(corrected)tools.append(book.btn('查看南礁的新航线',()=>{framePoints([...reefCorrection.old,...reefCorrection.safe]);draw();}));
 if(nav)tools.append(book.btn('去盐叶岛的路线',()=>{framePoints([...nav.stops,player]);draw();}));
 else if(goal&&!draft)tools.append(book.btn('当前目标',()=>{framePoints([player,goal]);draw();}));
 const changeZoom=factor=>{book.zoom=clamp(book.zoom*factor,.18,14);draw();};
 const minus=book.btn('−',()=>changeZoom(1/1.6)),plus=book.btn('＋',()=>changeZoom(1.6));
 minus.setAttribute('aria-label','缩小');plus.setAttribute('aria-label','放大');
 tools.append(minus,plus,book.btn('我的位置',()=>{book.mapX=null;book.mapZ=null;book.resourceId=null;book.zoom=5;draw();}));
 if(lookup){
  framePoints([player,lookup.site]);book.zoom=Math.min(5,book.zoom);book.resourceId=lookup.site.id;
 }else if(draft)framePoints([...reefCorrection.old,...reefCorrection.safe]);
 else if(taskPoint){framePoints([player,taskPoint]);book.zoom=Math.min(5,book.zoom);}
 else if(nav&&book.mapX==null)framePoints([...nav.stops,player]);
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});}
 function draw(){
  const W=stage.clientWidth,H=stage.clientHeight;if(!W||!H)return;
  const zoom=book.zoom,px=book.mapX??player.x,pz=book.mapZ??player.z;
  const sx=x=>W/2+(x-px)*zoom,sy=z=>H/2+(z-pz)*zoom;
  const dpr=Math.min(devicePixelRatio,2),cw=Math.round(W*dpr),ch=Math.round(H*dpr);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
  ctx.setTransform(cw/W,0,0,ch/H,0,0);ctx.lineWidth=1;
  ctx.fillStyle='#172c32';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#244048';
  for(let x=sx(0)%64;x<W;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=sy(0)%64;y<H;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
  for(const key of cells){
   const [cx,cz]=key.split(',').map(Number),x=cx*20,z=cz*20;
   if(sx(x)>W||sy(z)>H||sx(x+20)<0||sy(z+20)<0)continue;
   const pixels=zoom<.6?4:zoom<2?10:20;
   const cacheKey=key+'/'+pixels;
   let tile=tiles.get(cacheKey);
   if(!tile){
    tile=document.createElement('canvas');tile.width=tile.height=pixels;
    const paint=tile.getContext('2d'),step=20/pixels;
    for(let v=0;v<pixels;v++)for(let u=0;u<pixels;u++){
     const wx=x+(u+.5)*step,wz=z+(v+.5)*step;
     const h=app.terrainData.heightAt(wx,wz),nw=app.terrainData.heightAt(wx-3,wz-3);
     const relief=clamp((h-nw)*2.6,-12,12),contour=h>4&&Math.floor(h/10)!==Math.floor(nw/10)?6:0;
     const light=h<0?Math.max(23,51+h):Math.min(62,50+h*.035)+relief-contour;
     paint.fillStyle=h<0?'hsl('+Math.min(205,174-h*.65)+' 37% '+light+'%)':h<2.3?'#ddcfa6':'hsl(100 16% '+light+'%)';
     paint.fillRect(u,v,1,1);
    }
    // Keep long voyages bounded while dragging or zooming out across the islands.
    if(tiles.size<1024)tiles.set(cacheKey,tile);
   }
   ctx.drawImage(tile,sx(x),sy(z),20*zoom+.25,20*zoom+.25);
  }
  ctx.font='16px sans-serif';ctx.fillStyle='#f8eed4';
  for(const a of [{x:54,z:-74,name:'白墙港'},...islands])if(s.seen[Math.floor(a.x/20)+','+Math.floor(a.z/20)])ctx.fillText(a.name,sx(a.x)+6,sy(a.z)-6);
  for(const [mx,mz] of s.marks||[])if(s.seen[Math.floor(mx/20)+','+Math.floor(mz/20)])ctx.fillText("⚑",sx(mx),sy(mz));
  // Rumours: a hidden landmark shows as a "?" once the site that spreads its rumour is done.
  ctx.font='bold 18px sans-serif';ctx.fillStyle='#f3e2a8';
  for(const p of art.points)if(p.hidden&&p.rumorOf&&s.has(p.rumorOf)&&!s.has(p.id))ctx.fillText('?',sx(p.x)-5,sy(p.z)+6);
  ctx.font='16px sans-serif';
  for(const p of sites){
   if(!s.seen[Math.floor(p.x/20)+','+Math.floor(p.z/20)])continue;
   ctx.fillStyle=s.has(p.id)?'#c0ddae':'#f2d289';
   ctx.fillText(p.kind==='dock'?'⚓':p.kind==='stone-seat'?'△':'◇',sx(p.x),sy(p.z));
  }
  function course(points,color,dash=[]){
   ctx.strokeStyle='#14272dee';ctx.lineWidth=5;ctx.setLineDash(dash);ctx.beginPath();
   points.forEach((p,i)=>i?ctx.lineTo(sx(p.x),sy(p.z)):ctx.moveTo(sx(p.x),sy(p.z)));ctx.stroke();
   ctx.strokeStyle=color;ctx.lineWidth=2.2;ctx.stroke();ctx.setLineDash([]);
  }
  function marker(p,color,label){
   const x=sx(p.x),y=sy(p.z);
   if(x<12||x>W-12||y<12||y>H-12)return;
   ctx.fillStyle=color;ctx.strokeStyle='#14272d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,label?6:3.5,0,Math.PI*2);ctx.fill();ctx.stroke();
   if(label){
    ctx.font='600 13px sans-serif';
    const width=ctx.measureText(label).width,tx=clamp(x+11,5,W-width-10),ty=clamp(y-9,17,H-5);
    ctx.strokeStyle='#14272d';ctx.lineWidth=4;ctx.strokeText(label,tx,ty);ctx.fillText(label,tx,ty);
   }
  }
  for(const garden of app.reef.coralGardens||[]){
   if(!s.explored(garden.x,garden.z))continue;
   marker(garden,garden.canyon?'#e99dd2':'#bd95c7',zoom>1.35?garden.name:'');
  }
  for(const site of art.points)if(site.kind==='threat-cache'&&s.explored(site.x,site.z))marker(site,'#f3a460',zoom>1.18?'礁牙部落':'');

  if(plottedCourse){
   course(reefCorrection.old,'#f0a078',[5,5]);
   if(corrected)course(reefCorrection.safe,'#a6e4d4');
   marker(reefCorrection.reef,'#ffad86',reefCorrection.reef.name);
  }
  if(nav){
   course(nav.stops,'#b0dfd0',[8,4]);
   nav.stops.forEach((p,i)=>marker(p,i===nav.index?'#f6d48d':'#a8dfcf',i===nav.index?p.name:i===nav.stops.length-1?'盐叶岛泊位':''));
  }else if(goal&&!draft)marker(goal,'#f6d48d',goal.name);
  const groups=[];
  for(const p of found){
   const x=sx(p.x),y=sy(p.z);
   if(x<0||x>W||y<0||y>H)continue;
   const group=zoom<1.6&&p.id!==book.resourceId&&groups.find(g=>g.sites[0].id!==book.resourceId&&Math.hypot(g.x-x,g.y-y)<32);
   if(group){group.sites.push(p);continue;}
   groups.push({x,y,sites:[p]});
  }
  const selected=g=>g.sites.length===1&&g.sites[0].id===book.resourceId;
  groups.sort((a,b)=>Number(selected(b))-Number(selected(a)));
  const focus=layer.contains(document.activeElement)?document.activeElement.dataset.resource:null;
  const occupied=[...(goal?[{left:sx(goal.x)-9,top:sy(goal.z)-25,w:150,h:38}]:[]),{left:sx(player.x)-10,top:sy(player.z)-10,w:20,h:20},{left:8,top:H-35,w:96,h:29},{left:8,top:5,w:32,h:24}];
  const used=new Set();
  for(const group of groups){
   const {x,y,sites:groupSites}=group,p=groupSites[0],cluster=groupSites.length>1,active=selected(group);
   const pinKey=groupSites.map(v=>v.id).join('/')+(active?'/open':'');
   used.add(pinKey);
   let button=pins.get(pinKey);
   if(!button){
    const key=primary(p);
    const label=cluster?[...new Set(groupSites.map(v=>names[primary(v)]))].slice(0,2).join('、'):names[key];
    button=book.btn('',()=>{
     if(cluster){
      book.mapX=groupSites.reduce((sum,v)=>sum+v.x,0)/groupSites.length;
      book.mapZ=groupSites.reduce((sum,v)=>sum+v.z,0)/groupSites.length;
      book.zoom=clamp(Math.min(stage.clientWidth,stage.clientHeight)/Math.max(70,...groupSites.map(v=>Math.hypot(v.x-book.mapX,v.z-book.mapZ)*3)),1.7,10);
      book.resourceId=null;
     }else book.resourceId=active?null:p.id;
     draw();
     layer.querySelector('[data-resource="'+p.id+'"]')?.focus({preventScroll:true});
    });
    button.dataset.resource=p.id;button.className='tc-chart-pin';
    const gift=supplyGift(p,!s.found?.[p.id]);
    button.setAttribute('aria-expanded',String(active));button.setAttribute('aria-label',cluster?label+'等，放大查看 '+groupSites.length+' 个采集点':p.name+'，'+format(gift));
    button.classList.toggle('tc-chart-spent',groupSites.every(v=>(s.cool[v.id]||0)>s.clock||s.harvest?.[v.id]?.spent));
    const row=document.createElement('span');row.className='tc-chart-label';
    const text=document.createElement('strong');text.textContent=label;row.append(itemImage(key),text);
    if(cluster){const badge=document.createElement('small');badge.textContent='×'+groupSites.length;row.append(badge);}
    button.append(row);
    if(active){
     const detail=document.createElement('span');detail.className='tc-chart-detail';
     const site=document.createElement('b');site.textContent=p.name;
     const drops=document.createElement('span');drops.textContent='能采到 '+format(gift);
     const status=document.createElement('small');status.textContent=[Math.round(Math.hypot(p.x-player.x,p.z-player.z))+' 米',s.resourceStatus(p)].filter(Boolean).join(' · ');
     detail.append(site,drops,status);button.append(detail);
    }
    layer.append(button);pins.set(pinKey,button);
   }
   const box=placeLabel(x,y,button.offsetWidth,button.offsetHeight,W,H,occupied);
   button.style.left=box.left+'px';button.style.top=box.top+'px';
   ctx.strokeStyle=active?'#ffe8a7':'#d0ddca';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.3;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(clamp(x,box.left,box.left+box.w),clamp(y,box.top,box.top+box.h));ctx.stroke();
   ctx.beginPath();ctx.arc(x,y,2.6,0,2*Math.PI);ctx.fill();
  }
  for(const [key,button] of pins)if(!used.has(key)){button.remove();pins.delete(key);}
  if(focus&&!layer.contains(document.activeElement))layer.querySelector('[data-resource="'+focus+'"]')?.focus({preventScroll:true});
  ctx.save();ctx.translate(sx(player.x),sy(player.z));ctx.rotate(-app.player.yaw);ctx.fillStyle='#fff1bc';ctx.strokeStyle='#193533';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(5,6);ctx.lineTo(0,4);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const meters=[5,10,20,50,100,200,500].findLast(n=>n*zoom<=85)||5;
  ctx.fillStyle='#f4eedb';ctx.font='12px sans-serif';ctx.fillText('北 ↑',12,22);ctx.fillRect(12,H-10,meters*zoom,2);ctx.fillText(meters+' 米',12,H-16);
  minus.disabled=zoom<=.18;plus.disabled=zoom>=14;
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return;
  drag={x:e.clientX,y:e.clientY,cx:book.mapX??player.x,cz:book.mapZ??player.z};
  canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(!drag)return;
  book.mapX=drag.cx-(e.clientX-drag.x)/book.zoom;
  book.mapZ=drag.cz-(e.clientY-drag.y)/book.zoom;schedule();
 };
 canvas.onpointerup=e=>{
  if(!drag||!e.isPrimary)return;
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4){
   const r=canvas.getBoundingClientRect();
   book.mapX=drag.cx+(e.clientX-r.left-r.width/2)/book.zoom;
   book.mapZ=drag.cz+(e.clientY-r.top-r.height/2)/book.zoom;book.resourceId=null;
  }
  drag=null;schedule();
 };
 canvas.onpointercancel=()=>{drag=null;};
 stage.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY>0?1/1.2:1.2);},{passive:false});
 const resize=new ResizeObserver(schedule);resize.observe(stage);draw();
 return ()=>{resize.disconnect();cancelAnimationFrame(frame);};
}
