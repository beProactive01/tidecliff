// Connected four-metre modules, ported from game/areas/delves.gd. The same cells drive
// terrain excavation, physical openings, the roof and the player's return to the surface.
const line=(a,b)=>Array.from({length:b-a+1},(_,i)=>[0,-(a+i)]);
export const vaults=[
 {id:'headland',x:-98,z:464,gate:'headland-open',chains:[line(0,4),[[0,-2],[-1,-2],[-2,-2]],[[0,-3],[1,-3],[2,-3],[2,-4]]]},
 {id:'salt',x:648,z:-42,gate:'salt_door',chains:[line(0,2),[[0,-2],[1,-2],[2,-2]],[[0,-2],[-1,-2]]]},
 {id:'reef',x:-24,z:1666,gate:'reef_door',chains:[line(0,2),[[0,-2],[-1,-2],[-1,-3],[-2,-3]],[[0,-2],[1,-2],[2,-2],[2,-3],[2,-4]]]},
 {id:'cape',x:-1031,z:-661,gate:'bulkhead',chains:[line(0,7),[[0,-2],[-1,-2],[-2,-2],[-2,-3],[-2,-4]],[[0,-4],[1,-4],[2,-4],[2,-5],[2,-6]]]}
];
const shapes={NS:['corridor-straight',0],EW:['corridor-straight',1],ES:['corridor-corner',0],EN:['corridor-corner',1],NW:['corridor-corner',2],SW:['corridor-corner',3],ENS:['t-junction',0],ENW:['t-junction',1],NSW:['t-junction',2],ESW:['t-junction',3],S:['control-room',0],E:['control-room',1],N:['control-room',2],W:['control-room',3]};
const dirs=[[0,-1,'N'],[1,0,'E'],[0,1,'S'],[-1,0,'W']];
for(const v of vaults){
 const cells=new Map();for(const chain of v.chains)for(const [i,j] of chain)cells.set(i+','+j,[i,j]);
 v.cells=[...cells.values()].map(([i,j])=>{const open=dirs.filter(([dx,dz])=>cells.has((i+dx)+','+(j+dz))||(i===0&&j===0&&dz===1)).map(d=>d[2]).sort().join('');
  return {x:v.x+i*4,z:v.z+j*4,open,model:'cold-war-bunker-'+shapes[open][0],yaw:shapes[open][1]*Math.PI/2};});
}
export function excavate(t){
 t.vaultFloors={};
 for(const v of vaults){
  const y=Math.max(1.45,t.heightAt(v.x,v.z)-3.8);t.vaultFloors[v.id]=y;
  for(const cell of [...v.cells,...[1,2,3].map(i=>({x:v.x,z:v.z+i*4,ramp:i}))]){
   for(let z=cell.z-3;z<=cell.z+3;z++)for(let x=cell.x-3;x<=cell.x+3;x++){
    const i=Math.floor(x-t.origin),j=Math.floor(z-t.origin),k=j*t.res+i;
    const feather=Math.min(1,Math.max(0,3.5-Math.max(Math.abs(x+.5-cell.x),Math.abs(z+.5-cell.z))));
    const weight=cell.ramp?feather*Math.min(1,Math.max(0,(v.z+14-z)/12)):feather;
    t.heights[k]+=(y-.06-t.heights[k])*weight;t.rock[k]*=1-weight;t.path[k]=255*weight;
   }
  }
 }
}
export function addVaults(art){
 art.gates=[];
 for(const v of vaults){
  const y=art.app.terrainData.vaultFloors[v.id];
  for(const c of v.cells){
   art.asset(c.model,c.x,c.z,c.yaw,1,y);
   art.box(c.x,y-.05,c.z,3.94,.12,3.94,0,true,false);
   art.box(c.x,y+3.13,c.z,3.95,.3,3.95,0,true,false);
   for(const [dx,dz,d]of dirs)if(!c.open.includes(d))art.box(c.x+dx*1.92,y+1.42,c.z+dz*1.92,dx?.18:4,2.84,dz?.18:4);
  }
  const slot={args:['storehouse_bulkhead',v.x,v.z+1.75,0,.90,y],when:()=>!art.state?.has(v.gate)};
  art.stream.push(slot);
  const collider=art.box(v.x,y+1.27,v.z+1.75,3.7,2.54,.2);
  art.gates.push({v,collider,slot});
 }
}
