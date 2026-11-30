// Soundings along the marked outer channel, in world metres.
export const channel=[[64,36],[216,332],[360,324],[368,316],[376,308],[504,92]];
// Surveyed sector off the southeast reef. The dashed legacy track enters the shelf.
export const reefCorrection={
 old:[{x:245,z:2002},{x:278,z:1940},{x:290,z:1850}],
 safe:[{x:278,z:2012},{x:315,z:1940},{x:321,z:1842}],
 reef:{x:278,z:1940,name:'浅礁 · 实测'},
};

export function dockMooring({x,z,dx,dz}){
 return {x:x+dx*13+dz*3,z:z+dz*13-dx*3};
}

export function pilotageStops(dock){
 const names=['白墙港长栈桥 · 登船','东南出港红灯','外航道南标','成对灯标之间','外航道北标','盐叶岛西南导灯'];
 const turnRadii=[18,15,6,6,6,19];
 return [...channel.map(([x,z],i)=>({x,z,y:.5,name:names[i],radius:turnRadii[i]})),
  {...dockMooring(dock),y:.5,name:'盐叶岛泊位 · 减速靠岸',radius:13}];
}

export function advancePilotage(stops,step,position){
 const index=Math.min(Math.max(1,step||1),stops.length-1);
 const last=stops.at(-1);
 if(Math.hypot(last.x-position.x,last.z-position.z)<last.radius)return stops.length-1;
 let next=index;
 while(next<stops.length-1&&Math.hypot(stops[next].x-position.x,stops[next].z-position.z)<stops[next].radius)next++;
 return next;
}

export function kedgeTarget(x,z,terrain){
 const base=terrain.heightAt(x,z);
 if(base< -1.2)return null;
 let best=null;
 for(let i=0;i<32;i++){
  const angle=i*Math.PI/16,s=Math.sin(angle),c=Math.cos(angle);let last=base;
  for(let r=1;r<=38;r++){
   const nx=x+s*r,nz=z+c*r,h=terrain.heightAt(nx,nz);
   if(h>last+.34||h>base+.18)break;
   if(h< -1.9){if(!best||r<best.distance)best={x:nx,z:nz,distance:r};break;}
   last=h;
  }
 }
 return best;
}
