import {islands,coast} from './Archipelago.js';
import {sites} from './Route.js';
const angles={salt:2.45,mangrove:.32,pine:2.22,reef:-1.43,cape:.93,west:.06,east:1.63};
function landing(a){
 const t=angles[a.id],dx=Math.cos(t),dz=Math.sin(t);let r=a.r;
 for(let i=0;i<3;i++)r+=coast(a,a.x+dx*r,a.z+dz*r);
 return {id:a.id+'-dock',name:a.name+'泊位',x:a.x+dx*r,z:a.z+dz*r,dx,dz,yaw:Math.atan2(dx,dz),island:a};
}
export function landings(){return islands.filter(a=>a.id!=='first').map(landing);}
export function paths(){
 const all=[];
 for(const dock of landings()){
  const a=dock.island,at=(u,v)=>[a.x+u*a.r,a.z+v*a.r],start=[dock.x-dock.dx*5,dock.z-dock.dz*5];
  const high=at(.14,-.28),low=at(-.18,.19),hub=at(0,0);
  all.push([start,at((start[0]-a.x)/a.r*.7+.08,(start[1]-a.z)/a.r*.72),high,hub],[start,at((start[0]-a.x)/a.r*.53-.12,(start[1]-a.z)/a.r*.55+.19),low,hub]);
  for(const p of sites.filter(p=>coast(a,p.x,p.z)>0)){
   const v=[p.x,p.z],mid=Math.hypot(v[0]-high[0],v[1]-high[1])<Math.hypot(v[0]-low[0],v[1]-low[1])?high:low;
   all.push([mid,[(mid[0]+v[0])*.5+2,(mid[1]+v[1])*.5-2],v]);
  }
 }
 all.push([[48,-73],[28,-94],[-45,-111],[-83,-153],[-96,-177]],[[48,-73],[38,-121],[5,-149],[-45,-172],[-96,-177]],
 [[-96,-177],[-53,-202],[-85,-215],[-102,-230]],[[1,525],[4,508],[17,480],[20,464],[30,454]],[[-14,520],[-18,501],[-12,477],[-11,472]]);
 return all;
}
export function wearTrails(t){
 const {res,origin}=t;
 for(const points of paths())for(let l=1;l<points.length;l++){
  const [x,z]=points[l-1],[ex,ez]=points[l],dx=ex-x,dz=ez-z,len=Math.hypot(dx,dz);
  if(len<.2)continue;
  for(let v=0;v<=len;v+=1.1){const cx=x+dx*v/len,cz=z+dz*v/len,ci=Math.floor(cx-origin),cj=Math.floor(cz-origin);
   for(let j=cj-3;j<=cj+3;j++)for(let i=ci-3;i<=ci+3;i++){
    const k=j*res+i,d=Math.hypot(origin+i+.5-cx,origin+j+.5-cz);
    if(d>2.5||t.heights[k]<1.25||t.sand[k]>190)continue;
    t.path[k]=Math.max(t.path[k],Math.round(210*Math.min(1,(2.5-d)/1.55)));
   }
  }
 }
}
