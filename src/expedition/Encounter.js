// All conflict is optional. Stepping out of the marked room immediately ends the encounter.
export class Encounter{
 constructor(game){this.game=game;this.lastButton=false;}
 begin(point,choice){
  this.point=point;this.choice=choice;this.time=0;this.next=1.8;this.balance=3;this.recover=0;
  if(point.boss){
   this.game.book.close();this.phase='察看';this.phaseTime=0;this.retreats=0;
   this.game.book.feedback(point.species===29?'断桅的触腕在探灯。沿岩石绕到它侧后方，退回白绳。':'野猪在刨土。等它低头冲出，再侧移到围栏后面。');return;
  }
  this.game.book.close();this.game.book.feedback('对峙开始。侧移避开来势；对方收手时按 E 推开。退回走廊可结束。');
 }
 updateTerritory(dt){
  const game=this.game,p=game.app.player.position,s=game.state,a=this.point.actor;
  const squid=a.id===29,range=squid?10:12,home=Math.hypot(p.x-a.hx,p.z-a.hz);
  const d=Math.hypot(p.x-a.x,p.z-a.z),colliders=game.app.colliders;
  this.phaseTime+=dt;
  const cover=()=>{
   if(Math.abs(p.y-a.y)>2.3)return true;
   const count=Math.ceil(d/.8);
   for(let j=1;j<count;j++){const t=j/count,x=a.x+(p.x-a.x)*t,z=a.z+(p.z-a.z)*t,y=a.y+(p.y-a.y)*t+.56;
    if(game.art.ground(x,z)>y||colliders.resolveCapsule({x,y,z},.09,.15,0))return true;
   }
   return false;
  };
  const finish=(won)=>{
   this.point=null;a.restUntil=s.clock+35;a.mode='退回领地深处';a.alert=0;
   const id='encounter-'+a.serial;
   if(won&&!s.has(id)){const title=squid?'沉船暗舱的安全时机':'梯田围栏的避让路线';s.known[id]=title;s.journal.push({title,text:'你记下了对方试探、扑空和收势的位置。下次也可以从外侧通过。'});}
   game.book.feedback(won?'领地动物已退回，你把安全路线记进日志。':'你退出了领地，回程通畅。');game.save();
  };
  if(home>range||s.health<=12){finish(this.retreats>0);return;}
  if(this.phase==='察看'&&this.phaseTime>(squid?2.3:1.6)){
   if(cover()){finish(true);return;}
   this.phase='突进';this.phaseTime=0;this.strike={x:p.x,z:p.z};
   game.book.feedback(squid?'触腕伸向刚才的亮处，沿侧舷游开。':'它已经低头，横向避开冲线路径。');
  }else if(this.phase==='突进'){
   const dx=this.strike.x-a.x,dz=this.strike.z-a.z,len=Math.hypot(dx,dz),travel=Math.min(len,dt*(squid?2.4:5.2));
   const next={x:a.x+dx/(len||1)*travel,y:a.y,z:a.z+dz/(len||1)*travel};
   const blocked=colliders.resolveCapsule(next,squid ? .35 : .42,squid ? .65 : 1.1,.2);
   if(!blocked){a.x=next.x;a.z=next.z;a.y=game.art.ground(a.x,a.z);a.obj?.position.set(a.x,a.y+(squid ? .04 : .8),a.z);if(a.obj)a.obj.rotation.y=Math.atan2(dx,dz);}
   if(blocked||len<.4||this.phaseTime>2.4){
    if(d<1.28&&Math.abs(p.y-a.y)<1.8&&!cover()){s.health=Math.max(8,s.health-8);game.book.feedback('你被撞开了，沿原路撤出即可。');}
    else{this.retreats++;game.book.feedback('它扑了个空，趁它收势沿侧面撤出。');}
    this.phase='收势';this.phaseTime=0;
   }
  }else if(this.phase==='收势'&&this.phaseTime>2.1){
   if(this.retreats||cover()){finish(true);return;}
   this.phase='察看';this.phaseTime=0;
  }
 }
 update(dt){
  if(!this.point)return false;
  if(this.point.boss){this.updateTerritory(dt);return true;}
  const g=this.game,p=g.app.player,s=g.state,I=g.app.input,spot=this.point;this.time+=dt;
  const distance=Math.hypot(p.position.x-spot.x,p.position.z-spot.z);
  if(distance>8.5||s.health<=12){this.point=null;g.book.feedback('你退回到安全处。');return true;}
  const phase=this.time%3,side=I.down('KeyA')||I.down('KeyD'),guard=I.down('Space');
  if(phase>1.2&&phase<1.65&&this.time>=this.next){
   this.next=this.time+2.6;if(distance<3.3&&!side&&!guard){s.health=Math.max(10,s.health-7);g.book.feedback('顶撞让你退了一步。听到脚步声时向侧面移动。');}
   else g.book.feedback('对方扑了个空，趁收手时靠近按 E。');
  }
  if(I.hit('KeyE')){
   I.pressed.delete('KeyE');
   if(distance<4.2&&phase>=1.65&&this.time>this.recover){this.balance--;this.recover=this.time+.78;g.book.feedback('对方失去平衡，还能坚持 '+this.balance+' 次。');}
   else g.book.feedback('拉开一步，等对方扑空。');
  }
  if(!this.balance){this.point=null;if(spot.id==='zhou')g.interact(spot,this.choice,true);else{g.book.feedback('领地已让开，可从侧面退出。');s.known['encounter-'+spot.id]='已脱离';g.save();}}
  return true;
 }
}
