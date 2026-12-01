import {kedgeTarget} from './Pilotage.js';
import {Weather} from './Weather.js';
import {G} from '../core/Globals.js';
import {Vector3} from '../engine/index.js';
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
export class SeaLife {
 constructor(game){this.g=game;this.check=0;this.forward=new Vector3();this.conditions=new Weather(game);this.highWave=false;}
 haul(){
  const {app:a,book}=this.g,b=a.boatCtl;
  if(a.player.mode!=='boat')return;
  const to=kedgeTarget(b.position.x,b.position.z,a.terrainData);
  if(!to){book.feedback('此处无近岸浅滩可绞移。');return;}
  this.kedge=to;book.close();book.feedback('已向深水抛锚，缓缓收绞。离舵即停。');
 }
 update(dt){
  const g=this.g,a=g.app,s=g.state,p=a.player,b=a.boatCtl;
  if(this.kedge){
   const dx=this.kedge.x-b.position.x,dz=this.kedge.z-b.position.z,d=Math.hypot(dx,dz);
   if(p.mode!=='boat'||d<.5){this.kedge=null;}
   else{const advance=Math.min(d,dt*1.05);b.position.x+=dx/d*advance;b.position.z+=dz/d*advance;b.velocity.x*=Math.exp(-dt*4);b.velocity.z*=Math.exp(-dt*4);}
  }
  s.hull??=100;this.check-=dt;
  this.conditions.update(dt);
  G.seaLevel.value=.46*Math.sin(s.clock/84);
  if(p.mode==='walk'&&G.seaLevel.value>.26&&p.position.y<1.1&&Math.hypot(p.position.x+670,p.position.z+210)<170&&a.input.down('KeyW'))s.stamina=Math.max(0,s.stamina-dt*1.5);
  const channel=Math.hypot(p.position.x+29,p.position.z-2025);
  if(p.mode==='swim'&&channel>4.5&&channel<20&&p.position.y<-1.3)p.velocity.x+=dt*(.17+.26*G.seaLevel.value);
  if(this.check<=0){
   this.check=1.2;
   const total=Object.entries(s.bag).reduce((n,[k,q])=>n+q*(['cut_stone','bench_beam','workshop_iron'].includes(k)?1.6:.35),0);
   g.loadFactor=total>(s.bag.dive_bag?115:75)?.76:1;
   for(const item of g.art.points){
    if(item.kind!=='gather'||!s.cool[item.id])continue;
    const remaining=s.cool[item.id]-s.clock;
    // Hold fruit just before it ripens in view. Returning to a mature shrub leaves it ripe.
    const hold=item.prop==='fruit'?remaining>0&&remaining<=2:remaining<=0;
    if(hold&&Math.hypot(p.position.x-item.x,p.position.z-item.z)<20)s.cool[item.id]=s.clock+2;
   }
  }
  if(['boat','deck'].includes(p.mode)){
   const rough=this.conditions.values.surf>.51;
   const slam=Math.abs(b.velocity.y)>1.8&&rough;if(slam&&!this.highWave&&b.speed>3)s.hull=clamp(s.hull-(s.has('brace')?.35:1.1),0,100);
   this.highWave=slam;
   if(s.hull<15)b.throttle=Math.min(.32,b.throttle);
   if(a.game.state.fuelL<=.01&&a.input.down('KeyW')&&p.mode==='boat'&&b.speed<1.5)b.velocity.addScaledVector(b.forward(this.forward),dt*.75);
  }
 }
}
