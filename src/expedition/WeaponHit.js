// Player eye, aim and obstruction use world coordinates in both walking and swimming modes.
export function attackRay(player){
 const p=player.position,pitch=player.pitch??0,yaw=player.yaw??0,c=Math.cos(pitch);
 const eye=player.mode==='swim'?.162:player.crouched?1.05:1.62;
 return {origin:{x:p.x,y:p.y+eye,z:p.z},dir:{x:-Math.sin(yaw)*c,y:Math.sin(pitch),z:-Math.cos(yaw)*c}};
}

function openDistance(game,origin,dir,range){
 const colliders=game.app.colliders;
 const end=Math.min(range,colliders.raycast?.(origin,dir,range)??range);
 // Raycast covers thin solid boxes exactly. The short steps also check tree
 // trunks and the terrain/reef floor, which are separate collision structures.
 const steps=Math.ceil(end/.22),terrain=game.art;
 for(let i=1;i<=steps;i++){
  const d=end*i/steps;
  const p={x:origin.x+dir.x*d,y:origin.y+dir.y*d,z:origin.z+dir.z*d};
  if(terrain.ground(p.x,p.z)>p.y||colliders.resolveCapsule?.(p,.035,.07,0))return end*(i-1)/steps;
  if(game.app.player.mode==='swim'&&(game.app.reef?.floorHeightAt?.(p.x,p.z)??-Infinity)>p.y)return end*(i-1)/steps;
 }
 return end;
}

export function resolveWeaponHit(game,weapon,candidates){
 const {origin,dir}=attackRay(game.app.player),ranged=weapon.kind==='ranged';
 const open=ranged?openDistance(game,origin,dir,weapon.range):weapon.range;
 let closest=null,best=Infinity;
 for(const target of candidates){
  const dx=target.x-origin.x,dy=target.y-origin.y,dz=target.z-origin.z;
  const dist=Math.hypot(dx,dy,dz);
  if(dist<.001||dist-target.radius>weapon.range)continue;
  const along=dx*dir.x+dy*dir.y+dz*dir.z;
  if(along<=0)continue;
  const radius=target.radius+(ranged?Math.min(.18,.012*along):Math.min(.62,.50*along));
  const offSq=Math.max(0,dist*dist-along*along);
  if(offSq>radius*radius)continue;
  const contact=Math.max(0,along-Math.sqrt(radius*radius-offSq));
  if(contact>open||contact>=best)continue;
  const toward={x:dx/dist,y:dy/dist,z:dz/dist};
  const targetDistance=Math.max(0,dist-target.radius*.55);
  if(openDistance(game,origin,toward,targetDistance)<targetDistance-.01)continue;
  best=contact;closest=target;
 }
 return {target:closest,distance:closest?best:open};
}
