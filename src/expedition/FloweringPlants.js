import {sculpt} from './AnimalSculpt.js';
import {mulberry32} from '../util/Noise.js';

// A whole colony shares one indexed mesh. Heights and widths here are in metres.
export function floweringPlant(id,distant=false){
 const {body,ring,taper,patch,finish}=sculpt('foliage'),rand=mulberry32(id*911),tau=2*Math.PI;
 const colors=[0x678542,0x567a3d,0x78954f];
 function blade(base,angle,length,width,lift,droop,color,serrated=false){
  patch(distant?7:16,distant?2:6,(u,v)=>{
   const arc=Math.sin(Math.PI*u),teeth=serrated?1+.065*Math.sin(u*97):1;
   const reach=length*u,across=(v*2-1)*width*arc**.72*teeth;
   return [base[0]+Math.cos(angle)*reach-Math.sin(angle)*across,
    base[1]+u*lift+arc*droop-.24*Math.abs(across)+.08*width*Math.sin(tau*v)*arc,
    base[2]+Math.sin(angle)*reach+Math.cos(angle)*across];
  },(u,v)=>v===.5?0x9ea966:color);
 }
 function floret(x,y,z,r,color,lobes){
  patch(distant?10:20,distant?2:4,(u,v)=>{
   const a=u*tau,rad=r*(.22+.78*v)*(1+.20*Math.cos(lobes*a)*v);
   return [x+rad*Math.cos(a),y+r*(.24+.70*v-.23*v*v)+r*.13*v*Math.cos(lobes*a),z+rad*Math.sin(a)];
  },(u,v)=>v<.23?0xe7bb48:color);
 }
 if(id===67||id===68){
  const bean=id===67;
  for(let j=0;j<(bean?4:8);j++){
   const a=j*2.4,len=bean?.38:.24,px=.04*Math.cos(a),pz=.04*Math.sin(a);
   const point=u=>[px+len*u*Math.cos(a)+.018*Math.sin(5*u+a),.018+.035*u,pz+len*u*Math.sin(a)];
   taper([point(0),point(.35),point(.7),point(1)],bean?.005:.009,.002,bean?0x647847:0x976c54);
   for(let k=1;k<5;k++){const p=point(k/5);for(const side of [-1,1]){
    const t=a+side*(.8+k*.04),end=[p[0]+Math.cos(t)*.027,p[1]+.025,p[2]+Math.sin(t)*.027];
    if(bean){taper([p,end],.003,.0015,colors[1]);for(const off of [-.78,0,.78])blade(end,t+off,.063,.026,.024,.015,colors[(k+j)%3]);}
    else{const tip=[p[0]+.058*Math.cos(t),p[1]+.018,p[2]+.058*Math.sin(t)];body([p,tip],.014,.009,0x749b6f,10,12);}
   }}
   if(bean&&j%2===0){const p=point(.63);body([p,[p[0]+.016,p[1]+.028,p[2]+.03],[p[0]+.08,p[1]+.01,p[2]+.04]],.012,.015,0x779353);}
   if(!bean&&j%3===0){const p=point(.82);floret(...p,.012,0xb86ca0,5);}
  }
 }else if(id===69||id===70){
  const cattail=id===70;
  for(let j=0;j<12;j++){
   const a=j*2.4,r=.11*Math.sqrt(rand()),x=r*Math.cos(a),z=r*Math.sin(a),h=(cattail?.94:.52)*(.59+.45*rand());
   const tip=[x+.023*Math.cos(a),h,z+.023*Math.sin(a)];
   taper([[x,0,z],tip],cattail?.006:.003,.002,0x809057);
   for(let i=0;i<3;i++)blade([x,0,z],a+i*2.1,.10+.09*rand(),cattail?.016:.009,h*(.65+.22*rand()),h*.22,colors[(i+j)%3]);
   if(cattail)ring([[tip[0],h*.69,tip[2]],[tip[0],h*.92,tip[2]]],u=>{const v=.022*Math.min(1,.12+10*Math.min(u,1-u));return [v,v];},0x715038,16,18);
   else for(let i=0;i<5;i++){const t=a+i*tau/5;body([tip,[tip[0]+.045*Math.cos(t),h+.030,tip[2]+.045*Math.sin(t)]],.006,.006,0x95815a,8,9);}
  }
 }else if(id===74){
  for(let j=0;j<9;j++){
   const a=j*2.4,h=.25+.21*rand(),end=[.19*Math.cos(a),h,.19*Math.sin(a)];
   taper([[0,.012,0],[end[0]*.5,h*.51,end[2]*.4],end],.006,.002,0x776a46);
   for(let k=1;k<5;k++){const p=end.map(n=>n*k/5);for(const side of [-1,1])blade(p,a+side*(1.18+.1*k),.078,.031,.027,.022,colors[(k+j)%3],true);}
   const center=[end[0],h,end[2]];
   for(let i=0;i<23;i++){const t=i*2.4,r=.036*Math.sqrt(i/23);
    floret(center[0]+r*Math.cos(t),h+.028*(1-r/.04),center[2]+r*Math.sin(t),.011,i<7?0xf3c961:i<15?0xe6a144:0xcb806e,4);
   }
  }
 }else{
  const lily=id===73;
  for(let j=0;j<14;j++){const a=j*2.4;blade([.035*Math.cos(a),0,.035*Math.sin(a)],a,lily?.31:.18,lily?.018:.037,lily?.15:.11,.09,colors[j%3]);}
  for(let j=0;j<(lily?4:3);j++){
   const a=j*2.4,h=.29+.09*rand(),x=.112*Math.cos(a),z=.112*Math.sin(a);taper([[0,.014,0],[x*.32,h*.52,z*.32],[x,h,z]],.005,.0027,colors[1]);
   if(lily){
    floret(x,h,z,.031,0xece7c6,6);
    for(let k=0;k<6;k++){const t=a+k*tau/6;blade([x,h+.008,z],t,.108,.005,-.029,.020,0xedeccd);
     const tip=[x+.059*Math.cos(t),h+.046,z+.059*Math.sin(t)];taper([[x,h,z],tip],.0016,.0007,0xd7d5a0);body([tip,[tip[0]+.006,h+.047,tip[2]]],.002,.002,0xbe853d,6,7);}
   }else{
    for(let k=0;k<5;k++){const t=a+k*tau/5;blade([x,h,z],t,.039,k%2?.018:.009,.015,.014,k%2?0xcd9fa6:0x94966a);}
    floret(x,h+.008,z,.016,0x9f5583,3);
   }
  }
 }
 return finish();
}
