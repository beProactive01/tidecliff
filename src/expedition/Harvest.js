import {KitBuilder,LAYER,Shapes,place} from '../game/StallKit.js';
import {pieces} from './Voyage.js';
import {Vector3} from '../engine/index.js';

const seams={
 flint:{name:'燧石露头',gift:{cut_stone:4,carpentry_flint:5},color:[.27,.31,.34]},
 copper:{name:'孔雀石铜脉',gift:{cut_stone:2,copper_ore:4},color:[.13,.51,.38]},
 iron:{name:'赤褐铁脉',gift:{cut_stone:2,iron_ore:3},color:[.48,.21,.11]}
};

export class Harvest {
 constructor(game){
  this.game=game;this.ores=[];this.swings={};this.offset=new Vector3();
  const {app,art,state}=game,veg=app.vegetation;
  for(const [name,type,kind,rad] of [['palms','palms','椰树',.18],['trees','canopy','阔叶树',.32],['youngPalms','understory','幼棕榈',.10],['bananas','bananas','香蕉树',.19]]){
   veg?.records[name].forEach((r,i)=>{
    this.tree(r.x,r.y,r.z,rad*r.s,kind,hidden=>veg[type].setHidden(i,hidden));
   });
  }
  for(const slot of art.stream.filter(s=>s.args[0].startsWith('island_tree'))){
   const [,x,z,,scale]=slot.args;
   this.tree(x,art.ground(x,z),z,.16*scale,'林缘乔木',hidden=>{
    slot.when=()=>!hidden;if(slot.obj)slot.obj.visible=!hidden;
   });
  }
  for(const slot of art.stream.filter(s=>s.trunks)){
   for(const [i,[x,y,z,,scale]] of slot.trunks.entries()){
    const banana=slot.args[0]==='banana-plant';
    this.tree(x,y,z,(banana?.16:.13)*scale,banana?'香蕉树':'树蕨',()=>{
     slot.felled??=new Set();slot.felled.add(i);slot.obj?.hidePlant(i);
    });
   }
  }
  for(const site of game.fauna.actor){
   if(site.id<59||site.id>64)continue;
   const r=[.24,.14,.21,.27,.20,.23][site.id-59];
   app.colliders.addCylinder(site.x,site.z,r,site.y-.2,site.y+3,{tag:'specimen'});
  }
  const stone=new Map(),sites=art.points.filter(p=>p.id.endsWith('-quarry'));
  for(const [i,site] of sites.entries()){
   for(const [j,kind] of ['flint',i%2?'copper':'iron'].entries()){
    const x=site.x+(j?4:-3),z=site.z+(j?-3:2),y=art.ground(x,z),spec=seams[kind];
    if(!stone.has(kind))stone.set(kind,this.oreGeometry(kind));
    const mesh=art.mesh(stone.get(kind),x,y-.15,z,i*1.68);
    const node={id:site.id+'-'+kind,x,y,z,name:'开采 · '+spec.name,kind:'harvest',tool:'stone_pick',action:'凿矿',hits:3,gift:spec.gift};
    const cylinder=app.colliders.addCylinder(x,z,.76,y-.4,y+.8,{tag:'ore'});
    cylinder.harvest=node;this.ores.push(node);
    node.deplete=()=>{mesh.scale.set(1,.22,1);cylinder.disabled=true;};
    if(state.harvest?.[node.id]?.spent)node.deplete();
   }
  }
  // Old saves could build through a tree before trunks participated in placement.
  for(const b of state.pieces){
   const def=pieces.find(d=>d.id===b.id);
   for(const c of this.overlaps(b,def))if(c.tag==='trunk'){
    state.harvest??={};state.harvest[c.harvest.id]={hits:c.harvest.hits,spent:true,cleared:true};c.harvest.deplete(false);
   }
  }
 }
 tree(x,y,z,r,kind,hide){
  const {app,state,art}=this.game;
  const node={id:'tree/'+kind+'/'+x.toFixed(2)+'/'+z.toFixed(2),x,y,z,kind:'harvest',name:'砍伐 · '+kind,
   action:'砍伐',tool:'axe',hits:r>.24?4:3,gift:{carpentry_wood:r>.24?7:4,plant_fiber:2}};
  const c=app.colliders.addCylinder(x,z,r,y-.4,y+(r>.12?5:2.2),{tag:'trunk'});
  c.harvest=node;
  node.deplete=(showStump=true)=>{
   c.disabled=true;hide(true);if(!showStump)return;
   if(!this.stump){
    const kit=new KitBuilder(art.kit,131);
    kit.geometry(Shapes.cylinder(.81,1,.28,15),place(0,.14,0),{layer:LAYER.DECK});
    kit.geometry(Shapes.cylinder(.78,.80,.018,15),place(0,.286,0),{layer:LAYER.PAINTED,color:[.64,.47,.26]});
    this.stump=kit.build();
   }
   const stump=art.mesh(this.stump,x,y,z,x);stump.scale.set(r,1,r);
  };
  if(state.harvest?.[node.id]?.spent)node.deplete(!state.harvest[node.id].cleared);
 }
 oreGeometry(kind){
  const kit=new KitBuilder(this.game.art.kit,395);
  for(let j=0;j<8;j++){
   const a=j*2.4,r=j===0?0:.53,sz=j===0?1:.58;
   const x=r*Math.cos(a),z=r*Math.sin(a);
   kit.geometry(Shapes.sphere(.62),place(x,.26,z,a,.33,.26,sz),{layer:LAYER.PAINTED,color:[.32,.30,.27]});
   for(let k=0;k<4;k++)kit.box(.18,.075,.087,place(x+.17*Math.cos(a+k),.24+sz*.53-.025*k,z+.16*Math.sin(k),a+.45*k,.22,.21),{layer:LAYER.PAINTED,color:seams[kind].color});
  }
  return kit.build();
 }
 near(x,z,r=3.5){
  const world=this.game.app.colliders,found=new Set();
  for(let i=Math.floor((x-r)/16);i<=Math.floor((x+r)/16);i++)
   for(let j=Math.floor((z-r)/16);j<=Math.floor((z+r)/16);j++)
    for(const c of world.treeGrid.get(i+','+j)||[])
     if(c.harvest&&!c.disabled&&Math.hypot(c.x-x,c.z-z)<=r+c.radius)found.add(c);
  return [...found];
 }
 overlaps(at,def){
  const [w,,d]=def.size;
  const cs=Math.cos(at.yaw),sn=Math.sin(at.yaw);
  return this.near(at.x,at.z,Math.hypot(w,d)/2).filter(c=>{
   if(c.yMax<at.y||c.yMin>at.y+def.size[1])return false;
   const dx=c.x-at.x,dz=c.z-at.z;
   return Math.abs(dx*cs-dz*sn)<w/2+c.radius&&Math.abs(dx*sn+dz*cs)<d/2+c.radius;
  });
 }
 animate(){
  if(!this.swing)return;
  const key=this.swing,{app,art}=this.game;
  let mesh=this.swings[key];
  if(!mesh){
   const kit=new KitBuilder(art.kit,193);
   kit.geometry(Shapes.cylinder(.022,.026,.49,12),place(0,.035,0,0,0,.08),{layer:LAYER.DECK});
   if(key==='axe')kit.geometry(Shapes.cylinder(.095,.059,.055,7),place(-.04,.24,0,0,1.55,.27),{layer:LAYER.PAINTED,color:[.22,.25,.24]});
   else kit.geometry(Shapes.cylinder(.008,.052,.23,8),place(-.068,.24,0,0,0,1.23),{layer:LAYER.PAINTED,color:[.31,.32,.29]});
   for(let i=0;i<4;i++)kit.geometry(Shapes.cylinder(.028,.028,.012),place(-.015,.195+i*.014,0),{layer:LAYER.ROPE});
   mesh=this.swings[key]=art.mesh(kit.build(),0,0,0);mesh.castShadow=false;
  }
  const t=1-(this.nextHit-performance.now())/320;
  mesh.visible=t<1;
  if(!mesh.visible){this.swing=null;return;}
  const stroke=Math.sin(Math.PI*Math.max(0,t)),cam=app.camera;
  mesh.position.copy(this.offset.set(.23-.09*stroke,-.27+.05*stroke,-.43-.18*stroke).applyQuaternion(cam.quaternion)).add(cam.position);
  mesh.quaternion.copy(cam.quaternion);mesh.rotateX(.40-stroke*1.2);mesh.rotateZ(-.38+.45*stroke);
 }
 hit(node){
  const {state,app,book}=this.game,p=app.player.position;
  if(state.harvest?.[node.id]?.spent||Math.hypot(p.x-node.x,p.z-node.z)>3.5||Math.abs(p.y-node.y)>3.7)return;
  if(performance.now()<(this.nextHit||0))return;
  const before=state.harvest?.[node.id];
  const message=state.strike(node),after=state.harvest?.[node.id];
  if(before===after||after.spent)book.feedback(message);
  if(before===after)return;
  this.nextHit=performance.now()+320;this.swing=node.tool;
  this.animate();
  if(after.spent)node.deplete();
  this.game.save();
 }
}
