import {Vector3} from '../engine/index.js';
import {firstPier} from './Route.js';
import {model} from './Models.js';

const island={x:firstPier.x,z:firstPier.z+firstPier.length/2+3.27,name:'初望屿栈桥',shore:[firstPier.x,firstPier.z+firstPier.length/2-.8,firstPier.top]};
export const portBerth={x:51.5,z:22,name:'白墙港栈桥',shore:[54.4,22,2.3]};
const channel=[[65,565],[120,540],[120,420],[88,320],[40,75],[40,24]].map(([x,z])=>({x,z,name:z<80?'绕过栈桥外侧':'绕岛航道',reach:z<80?4:15}));
// Sounded fairways around the island shelves, ordered outward from the harbor mouth.
const seaRoutes={
 salt:[[280,291],[376,243]],reef:[[88,771]],
 cape:[[-224,267],[-344,243],[-752,-93],[-848,-189]],
};
const probe=new Vector3();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export class FerrySailing{
 constructor(game){this.g=game;this.turnView=0;this.pitch=.23;}
 clearWater(x,z,draft=.45){
  probe.set(x,.1,z);
  return this.g.art.ground(x,z)<-draft&&!this.g.app.colliders.resolveCapsule(probe,.68,1,.15);
 }
 berth(id){
  if(id==='first')return island;
  if(id==='port')return portBerth;
  const station=this.g.art.points.find(p=>p.id==='ferry-'+id);
  if(!station)return null;
  for(let r=2;r<=96;r+=2)for(let i=0;i<32;i++){
   const a=i*Math.PI/16,x=station.x+r*Math.sin(a),z=station.z+r*Math.cos(a);
   if(!this.clearWater(x,z,1.6))continue;
   // Leave enough room to swing the whole hull away from the beach when casting off.
   let clear=true;
   for(let side=0;side<12&&clear;side++){
    const angle=side*Math.PI/6;
    clear=this.clearWater(x+3.8*Math.sin(angle),z+3.8*Math.cos(angle),.75);
   }
   if(clear)return {x,z,name:station.name.split('：').at(-1)+'靠岸处',shore:[station.x,station.z,station.y]};
  }
  return null;
 }
 get next(){
  const t=this.g.state.passage;
  return t&&{...(t.stops[t.leg]||t.end),kind:'ferry',y:1};
 }
 start(from,to,fare){
  const g=this.g,s=g.state;
  if(s.passage)return;
  const start=this.berth(from),end=this.berth(to);
  if(!start||!end){g.book.feedback('这里没有能下水的泊位。');return;}
  const islandId=from==='port'?to:from;
  const outward=islandId==='first'?[...channel].reverse():[
   ...channel.slice(-2).reverse(),...seaRoutes[islandId].map(([x,z])=>({x,z,name:'外海航道',reach:8}))
  ];
  const stops=from==='port'?outward:outward.reverse();
  // Cast off parallel to the pier before turning west, so the stern clears the piles.
  if(from==='port')stops.unshift({x:49,z:29,reach:2,name:'驶离栈桥'});
  stops.push(end);
  if(fare)s.transfer(fare,-1);
  s.passage={from,to,x:start.x,z:start.z,yaw:Math.atan2(stops[0].x-start.x,stops[0].z-start.z),speed:0,leg:0,stops,end};
  g.book.close(false);this.board();g.save();
 }
 board(){
  const g=this.g,t=g.state.passage,p=g.app.player;
  this.turnView=0;this.pitch=.23;p.mode='ferry';p.velocity.set(0,0,0);p.position.set(t.x,.8,t.z);
  g.art.syncFerryDecks(g.state);g.art.streamNear(t.x,t.z);
  this.loading??=model('lagoon_outrigger').then(mesh=>{this.mesh=mesh;mesh.visible=false;g.app.scene.add(mesh);}).catch(()=>{this.loading=null;});
  g.book.refresh();
 }
 stop(){
  if(this.mesh)this.mesh.visible=false;
  delete this.g.state.passage;
  this.g.art.syncFerryDecks(this.g.state);
 }
 tick(dt){
  const g=this.g,a=g.app,p=a.player,t=g.state.passage,input=a.input;
  if(!t||g.book.tab)return;
  const look=input.consumeLook();
  this.turnView-=look.x*.003;this.pitch=Math.max(.08,Math.min(.95,this.pitch+look.y*.003));
  const drive=Number(input.down('KeyW'))-Number(input.down('KeyS'));
  const turn=Number(input.down('KeyA'))-Number(input.down('KeyD'));
  t.speed+=(drive*(drive<0?3:12)-t.speed)*(1-Math.exp(-dt*(drive?.8:1.5)));
  const yaw=t.yaw+turn*dt*(.7+Math.min(Math.abs(t.speed)*.07,.5))*(t.speed<-.2?-1:1);
  const dx=Math.sin(yaw),dz=Math.cos(yaw),x=t.x+dx*t.speed*dt,z=t.z+dz*t.speed*dt;
  // Test the bow, middle and stern against the same shore and solid props as the player.
  let blocked=false;
  for(const along of [-3.5,0,3.5]){
   if(!this.clearWater(x+dx*along,z+dz*along)){blocked=true;break;}
  }
  if(!blocked){t.x=x;t.z=z;t.yaw=yaw;}else{t.speed=0;t.yaw=yaw;}
  if(t.leg<t.stops.length-1&&dist(t,t.stops[t.leg])<(t.stops[t.leg].reach||15))t.leg++;
  const water=p.waterH+.23;
  if(this.mesh){
   this.mesh.visible=true;this.mesh.position.set(t.x,water,t.z);
   this.mesh.rotation.set(.018*Math.sin(g.state.clock*1.4),t.yaw,.022*Math.sin(g.state.clock*.9));
  }
  p.position.set(t.x,water+.55,t.z);p.yaw=t.yaw+Math.PI;
  const view=t.yaw+this.turnView,reach=9*Math.cos(this.pitch);
  a.camera.position.set(t.x-Math.sin(view)*reach,water+2+9*Math.sin(this.pitch),t.z-Math.cos(view)*reach);
  a.camera.position.y=Math.max(a.camera.position.y,g.art.ground(a.camera.position.x,a.camera.position.z)+.7);
  a.camera.lookAt(t.x,water+1.1,t.z);
 }
 arrive(){
  const g=this.g,s=g.state,t=s.passage,[x,z,y]=t.end.shore;
  this.stop();g.move(x,z,0,y+.05);
  g.art.streamNear(x,z);s.survey(x,z);
  if(t.to==='port'&&s.target?.id==='harbor'){
   const site=g.art.points.find(p=>p.id==='harbor'),result=s.visit(site);
   if(!s.checkpoint)s.checkpoint={x,z};
   g.book.dialog(site.name,result);
  }
  g.book.refresh();g.save();
 }
}
