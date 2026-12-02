import {fieldWeapon} from './Weapons.js';
const defaultPad=['Space','KeyE','KeyR','KeyB','KeyC','ShiftLeft','KeyL','mouse','KeyJ','KeyM'];
const actions={KeyW:'前进',KeyS:'后退',KeyA:'向左',KeyD:'向右',KeyE:'互动／攻击',KeyG:'格挡',Space:'跳跃／上浮',KeyC:'下潜／蹲伏',ShiftLeft:'奔跑',KeyR:'鱼竿',KeyM:'海图',KeyJ:'任务',KeyB:'背包',KeyK:'制作',KeyL:'提灯',KeyT:'旋转构件',KeyX:'取消放置',Digit1:'进食',Digit2:'饮水',Digit3:'切换武器'};
export class Controls{
 constructor(game){
  this.game=game;this.options=game.state.options??={bindings:{},sensitivity:1,calm:false,steady:false,toggleSprint:false};
  for(const [key,action] of Object.entries(this.options.bindings))if(action==='KeyQ')delete this.options.bindings[key];
  this.options.pad??=[...defaultPad];this.options.touchMargin??=18;this.options.touchSide??='right';
  this.padKeys=new Set();this.padButtons=[];this.touchKeys=new Set();this.sprintToggle=false;
  const remap=(e)=>{
   if(!game.active||e.tcMapped)return;
   if(this.capture&&e.type==='keydown'){e.preventDefault();e.stopImmediatePropagation();const action=this.capture;this.capture=null;if(e.code!=='Escape'){
     const map=this.options.bindings;for(const [physical,target] of Object.entries(map))if(target===action||physical===e.code)delete map[physical];map[e.code]=action;}
    game.book.open('操作');game.save();return;}
   const target=this.options.bindings[e.code];
   if(game.book.tab&&(!['KeyJ','KeyB','KeyK','KeyM'].includes(target)||e.target?.matches?.('input, select, textarea, [contenteditable]')))return;
   if(target&&target!==e.code){e.preventDefault();e.stopImmediatePropagation();this.event(target,e.type==='keydown');}
  };
  window.addEventListener('keydown',remap,true);window.addEventListener('keyup',remap,true);
  this.touchUI();this.layoutTouch();
  this.options.frameMode??='balanced';
  this.applyFrameMode();
  game.app.engine.onResize.push(()=>this.updateResolution());
  game.app.audio?.setMasterVolume(this.options.volume??.8);
  game.app.audio?.setMuted(this.options.muted??false);
 }
 applyFrameMode(){
  const app=this.game.app,mode=this.options.frameMode;
  if(!app.post)return;
  const low=mode==='low',native=mode==='native';
  app.post.aaMode='taa';
  app.post.motionBlur.shutter.value=0;
  app.post.params.aoStrength.value=low?0:1;
  app.post.underwaterLightShafts=!low;
  if(app.haze)app.haze.shafts.value=low?0:1;
  app.refraction.scale=low?.32:.50;
  app.shadows.periods=low?[3,6,12]:native?[1,2,4]:[2,4,8];
  app.shadows.setQuality(low?1024:2048,low?0:1);
  const presetScale=low?.65:native?1:.85;
  const scale=app.qs.has('scale') ? Number(app.qs.get('scale'))||1 : presetScale;
  app.setRenderScale(scale);
  if(low&&app.clouds)app.clouds.resolutionScale=Math.min(app.post.scale,.48);
  if(app.engine.nativePixels!==native){
   app.engine.nativePixels=native;
   app.engine.resize();
  }
  this.updateResolution();
  app.post.taau._needsRestart=true;
  for(const cascade of app.shadows.cascades)cascade.dirty=true;
 }
 updateResolution(){
  if(!this.resolution?.isConnected)return;
  const {engine,post}=this.game.app,{width,height}=engine;
  const internal=Math.max(1,Math.round(width*post.scale))+' × '+Math.max(1,Math.round(height*post.scale));
  this.resolution.textContent='渲染 '+internal+' · 输出 '+width+' × '+height;
 }
 event(code,down){const e=new KeyboardEvent(down?'keydown':'keyup',{code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code,bubbles:true,cancelable:true});e.tcMapped=true;window.dispatchEvent(e);}
 tap(code){this.event(code,true);this.event(code,false);}
 touchUI(){
  const box=this.touch=document.createElement('div');box.className='tc-touch';document.body.append(box);
  const stick=document.createElement('div');stick.className='tc-stick';stick.textContent='移动';box.append(stick);
  const move=e=>{const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
   for(const [code,on] of [['KeyW',dy<-.13],['KeyS',dy>.13],['KeyA',dx<-.13],['KeyD',dx>.13]]){if(on!==this.touchKeys.has(code)){this.event(code,on);on?this.touchKeys.add(code):this.touchKeys.delete(code);}}};
  stick.onpointerdown=e=>{e.preventDefault();stick.setPointerCapture(e.pointerId);move(e);};
  stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))move(e);};
  stick.onpointerup=stick.onpointercancel=()=>{for(const code of this.touchKeys)this.event(code,false);this.touchKeys.clear();};
  const keys=document.createElement('div');keys.className='tc-touchkeys';box.append(keys);
  for(const [label,code] of [['互动','KeyE'],['格挡','KeyG'],['跳／浮','Space'],['下潜','KeyC'],['鱼竿','KeyR'],['抛／收','mouse']]){
   const b=document.createElement('button');b.textContent=label;keys.append(b);
   if(code==='KeyE')this.touchInteract=b;
   if(code==='mouse')this.touchPrimary=b;
   if(code==='KeyG'){b.hidden=true;this.touchGuard=b;}
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(code==='mouse')this.game.app.input.mouseDown=true;else this.event(code,true);};
   b.onpointerup=b.onpointercancel=()=>{if(code==='mouse')this.game.app.input.mouseDown=false;else this.event(code,false);};
  }
  const canvas=this.game.app.engine.domElement;
  let look=null;canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){canvas.setPointerCapture(e.pointerId);look=[e.pointerId,e.clientX,e.clientY];}});
  canvas.addEventListener('pointermove',e=>{if(look?.[0]!==e.pointerId)return;const l=this.game.app.input.look;l.x+=(e.clientX-look[1])*1.7;l.y+=(e.clientY-look[2])*1.7;look=[e.pointerId,e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',()=>look=null);canvas.addEventListener('pointercancel',()=>look=null);
 }
 layoutTouch(){
  this.touch.style.setProperty('--tc-inset',this.options.touchMargin+'px');
  this.touch.style.flexDirection=this.options.touchSide==='left'?'row-reverse':'row';
 }
 update(dt){
  const g=this.game;if(!g.active)return;
  this.touch.hidden=!!g.book.tab;
  const combat=!!g.encounter.target?.canFight;
  const label=combat?'攻击':'互动';
  if(this.touchInteract.textContent!==label)this.touchInteract.textContent=label;
  const primary=fieldWeapon(g)?'攻击':'抛／收';
  if(this.touchPrimary.textContent!==primary)this.touchPrimary.textContent=primary;
  this.touchPrimary.hidden=combat;
  this.touchGuard.hidden=!combat||g.app.player.mode==='swim';
  let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);}catch{}
  if(pad){
   const buttons=this.options.pad;
   buttons.forEach((code,i)=>{const on=!!pad.buttons[i]?.pressed;if(on===!!this.padButtons[i])return;this.padButtons[i]=on;
    if(code==='mouse')g.app.input.mouseDown=on;else this.event(code,on);});
   if(g.book.tab){if(pad.buttons[12]?.pressed||pad.buttons[13]?.pressed){if(!this.navDelay||performance.now()>this.navDelay){const items=[...g.book.panel.querySelectorAll('button:not(:disabled),summary,a[href]')].filter(el=>el.getClientRects().length),index=items.indexOf(document.activeElement);items[(index+(pad.buttons[12]?.pressed?-1:1)+items.length)%items.length]?.focus();this.navDelay=performance.now()+240;}}if(pad.buttons[0]?.pressed&&!this.confirm)document.activeElement?.click?.();this.confirm=pad.buttons[0]?.pressed;return;}
   const axes=pad.axes,on=new Set();if(axes[0]>.22)on.add('KeyD');if(axes[0]<-.22)on.add('KeyA');if(axes[1]>.22)on.add('KeyS');if(axes[1]<-.22)on.add('KeyW');
   for(const key of this.padKeys)if(!on.has(key))this.event(key,false);
   for(const key of on)if(!this.padKeys.has(key))this.event(key,true);
   this.padKeys=on;
   const dead=x=>Math.abs(x||0)<.13?0:x;g.app.input.look.x+=dead(axes[2])*dt*680;g.app.input.look.y+=dead(axes[3])*dt*590;
  }else if(this.padKeys.size){for(const k of this.padKeys)this.event(k,false);this.padKeys.clear();}
  if(g.book.tab)return;
  g.app.input.look.x*=this.options.sensitivity;g.app.input.look.y*=this.options.sensitivity;
  if(this.options.toggleSprint){if(g.app.input.hit('ShiftLeft'))this.sprintToggle=!this.sprintToggle;if(this.sprintToggle)g.app.input.keys.add('ShiftRight');else g.app.input.keys.delete('ShiftRight');}
 }
 settings(box){
  const g=this.game,o=this.options;
  const title=document.createElement('h2');title.textContent='设置';box.append(title);
  const row=(name,control,detail)=>{
   const label=document.createElement('label');label.className='tc-setting-row';
   const text=document.createElement('span');text.textContent=name;label.append(text,control);
   control.setAttribute('aria-label',name);
   if(detail)label.append(detail);
   box.append(label);
  };
  const quality=document.createElement('select');
  quality.add(new Option('低配（65%）','low'));
  quality.add(new Option('流畅（85%）','balanced'));
  quality.add(new Option('精细（屏幕原生）','native'));
  quality.value=o.frameMode;
  const resolution=this.resolution=document.createElement('small');
  quality.onchange=()=>{o.frameMode=quality.value;this.applyFrameMode();g.save();};
  row('画质',quality,resolution);
  this.updateResolution();

  const volume=document.createElement('input');volume.type='range';volume.min=0;volume.max=100;volume.step=1;
  volume.value=Math.round((o.volume??.8)*100);
  const level=document.createElement('output');level.value=volume.value+'%';
  volume.oninput=()=>{o.volume=Number(volume.value)/100;a.audio?.setMasterVolume(o.volume);level.value=volume.value+'%';};
  volume.onchange=()=>g.save();
  row('总音量',volume,level);
  const mute=document.createElement('input');mute.type='checkbox';mute.checked=!!o.muted;
  mute.onchange=()=>{o.muted=mute.checked;a.audio?.setMuted(o.muted);g.save();};
  row('静音',mute);

  const steady=document.createElement('input');steady.type='checkbox';steady.checked=!!o.steady;
  steady.onchange=()=>{o.steady=steady.checked;g.save();};
  row('减少镜头晃动',steady);
 }
 menu(box){
  const g=this.game,b=g.book,o=this.options;
  const title=document.createElement('h2');title.textContent='操作与辅助';box.append(title);
  const guide=document.createElement('details'),summary=document.createElement('summary'),help=document.createElement('p');
  summary.textContent='钓鱼与手柄操作';help.textContent='拿起鱼竿后，按住左键蓄力，松手抛线。鱼咬钩时点按，搏鱼时按住收线。手柄左摇杆移动，右摇杆环顾。';
  guide.append(summary,help);box.append(guide);
  box.append(b.btn('画质与声音设置',()=>b.open('设置')));
  for(const [key,label]of [['calm','轻松生存和钓鱼'],['steady','减少镜头晃动'],['toggleSprint','切换奔跑']])box.append(b.btn(label+'　'+(o[key]?'开':'关'),()=>{o[key]=!o[key];b.open('操作');g.save();}));
  box.append(b.btn('镜头灵敏度 ×'+o.sensitivity,()=>{o.sensitivity=({'.65':1,'0.65':1,'1':1.4,'1.4':.65})[String(o.sensitivity)]||1;b.open('操作');g.save();}));
  box.append(b.btn('触屏动作在'+(o.touchSide==='left'?'左侧':'右侧'),()=>{o.touchSide=o.touchSide==='left'?'right':'left';this.layoutTouch();b.open('操作');g.save();}));
  box.append(b.btn('触屏边距 '+o.touchMargin,()=>{o.touchMargin=o.touchMargin===18?32:o.touchMargin===32?52:18;this.layoutTouch();b.open('操作');g.save();}));
  for(let index=0;index<4;index++)box.append(b.btn('手柄 '+['A','B','X','Y'][index]+'　'+actions[o.pad[index]],()=>{
   const other=(index+1)%4;[o.pad[index],o.pad[other]]=[o.pad[other],o.pad[index]];b.open('操作');g.save();
  }));
  const bindings=document.createElement('h3');bindings.textContent='键盘绑定';box.append(bindings);
  for(const [code,label]of Object.entries(actions)){const key=Object.keys(o.bindings).find(k=>o.bindings[k]===code)||code;box.append(b.btn(label+'　'+key.replace('Key',''),()=>{this.capture=code;b.feedback('按新的按键，Esc 取消。');}));}
 }
}
