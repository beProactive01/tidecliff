// Replays movement and collision at a fixed physics timestep between interactions.
// The renderer and native FFT are tested independently in real time. This runs inside
// the started release page and never writes a character position or inventory.
export function navigatorFor(app){
 const p=app.player,input=app.input,art=app.expedition.art,stats={walk:0,swim:0,steps:0,meals:0,drinks:0,minHealth:100},dt=1/15;
 const ground=(x,z)=>art.ground(x,z);
 function open(x,z){
  const y=ground(x,z);
  const trial={x,z,y:Math.max(-.68,app.colliders.groundHeightAt(x,z,y+.53),y)};
  return !app.colliders.resolveCapsule(trial,.32,1.75,.4);
 }
 // Short detours use eight-neighbour A* with exact-world colliders, on demand.
 function detour(x,z,lookahead=15){
  const ox=p.position.x,oz=p.position.z,dist=Math.hypot(x-ox,z-oz),reach=Math.min(lookahead,dist),ex=(x-ox)/dist*reach,ez=(z-oz)/dist*reach;
  let nodes=[{i:0,j:0,cost:0,score:reach,prev:null}],best=new Map(),last;
  for(let visits=0;nodes.length&&visits<1900;visits++){
   let at=0;for(let k=1;k<nodes.length;k++)if(nodes[k].score<nodes[at].score)at=k;
   const n=nodes.splice(at,1)[0];
   if(Math.hypot(n.i-ex,n.j-ez)<1.4){last=n;break;}
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    if(!i&&!j)continue;
    const a=n.i+i,b=n.j+j,key=a+','+b,cost=n.cost+Math.hypot(i,j);
    if(cost>40||cost>=(best.get(key)??Infinity)||!open(ox+a,oz+b)||!open(ox+n.i+i*.5,oz+n.j+j*.5))continue;
    best.set(key,cost);nodes.push({i:a,j:b,cost,score:cost+Math.hypot(a-ex,b-ez),prev:n});
   }
  }
  if(!last)return [];
  const path=[];for(let n=last;n.prev;n=n.prev)path.unshift([ox+n.i,oz+n.j]);
  return path;
 }
 function travel(site,close){
  if(!site.waypoint){
   for(const {v} of art.gates){
    const cellNear=(point)=>v.cells.find(c=>Math.abs(point.x-c.x)<2.15&&Math.abs(point.z-c.z)<2.15);
    const from=cellNear(p.position),to=cellNear(site);
    if(!from&&!to)continue;
    const entry=v.cells[0],start=from||entry,goal=to||entry;
    if(!from){
     for(const offset of [14,9,5.5,3])travel({id:v.id+'-入口',x:v.x,z:v.z+offset,waypoint:true,precise:true});
    }
    const queue=[[start]],seen=new Set([start]);
    while(queue.length){
     const path=queue.shift(),tail=path.at(-1);
     if(tail===goal){for(const c of path)travel({...c,id:v.id+'-过道',waypoint:true,precise:true,tolerance:.55});break;}
     for(const next of v.cells)if(!seen.has(next)&&Math.abs(next.x-tail.x)+Math.abs(next.z-tail.z)===4){
      seen.add(next);queue.push([...path,next]);
     }
    }
    if(!to)for(const offset of [3,5.5,9,14])travel({id:v.id+'-出门',x:v.x,z:v.z+offset,waypoint:true,precise:true});
   }
  }
  let stale=0,side=1,way=[],lastDistance=Infinity;
  const tolerance=site.tolerance??(site.precise?.22:.92);
  input.keys.clear();input.enabled=true;
  const initial=Math.hypot(site.x-p.position.x,site.z-p.position.z);
  const budget=Math.ceil((initial+210)*18);
  for(let k=0;k<budget;k++){
   const pos=p.position,dx=site.x-pos.x,dz=site.z-pos.z,d=Math.hypot(dx,dz);
   const vertical=site.y!==undefined&&site.y< -1.3&&p.position.y>site.y+1.6;
   if((d<tolerance||!site.precise&&d<2.7&&close?.())&&!vertical){
    if(!site.precise&&p.mode==='walk'&&!p.grounded){
     input.keys.clear();p.update(dt);continue;
    }
    break;
   }
   if(way.length&&Math.hypot(way[0][0]-pos.x,way[0][1]-pos.z)<.35)way.shift();
   const [x,z]=way[0]||[site.x,site.z],oldX=pos.x,oldZ=pos.z;
   p.yaw=Math.atan2(pos.x-x,pos.z-z);p.pitch=d<4&&vertical?-.7:0;
   input.keys.clear();if(d>tolerance)input.keys.add('KeyW');
   if(!way.length&&d>3&&app.expedition.state.stamina>8)input.keys.add('ShiftLeft');
   if(d<4&&vertical)input.keys.add('KeyC');
   else if(p.mode==='swim'&&d>4)input.keys.add('Space');
   if(k%8===0&&stale>4)input.pressed.add('Space');
   if(site.kind==='ferry-crisis'){
    app.expedition.sea.update(dt);
    art.updateFirstFerry(dt,app.expedition.state);
   }
   p.update(dt);input.pressed.clear();
   const state=app.expedition.state;
   if(state.water<54&&state.bag.boiled_water>0){state.use('boiled_water');stats.drinks++;}
   if(state.food<53){const food=['berries','roast_plant','fish_cooked','trip_food'].find(k=>state.bag[k]>0);if(food){state.use(food);stats.meals++;}}
   state.tick(dt,p.mode==='swim'&&p.camera.position.y<p.waterH-.25,input.down('ShiftLeft'));
   stats.minHealth=Math.min(stats.minHealth,state.health);
   if(!state.health)throw Error('途中补给耗尽 '+site.id);
   const moved=Math.hypot(pos.x-oldX,pos.z-oldZ);stats[p.mode]=(stats[p.mode]||0)+moved;stats.steps++;
   if(moved<.035&&!vertical)stale++;else stale=Math.max(0,stale-1);
   if(stale>=11){way=detour(site.x,site.z);stale=0;
    if(!way.length){const a=p.yaw+side*1.33;side*=-1;way=[[pos.x-Math.sin(a)*3,pos.z-Math.cos(a)*3]];}}
   if(k%700===699&&Math.abs(lastDistance-d)<1)way=detour(site.x,site.z,30);
   if(k%700===699)lastDistance=d;
   if(k===budget-1)throw Error('步行预算耗尽 '+site.id+' '+d.toFixed(1));
  }
  input.keys.clear();
 }
 return {travel,stats};
}
