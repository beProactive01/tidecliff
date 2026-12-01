import {mulberry32} from '../util/Noise.js';
import {channel,reefCorrection} from './Pilotage.js';
import {coralCanyonPoint,inCoralCanyonLane} from './CoralCanyon.js';

// Paired underwater sites at each named coast. Coordinates refer to world
// metres. Angle points along the long edge of a reef rather than toward its dock.
const districts=[
 {id:'first',name:'初望屿',form:'canyon',patches:[[48,541,.28]]},
 {id:'port',name:'白墙港',form:'terraces',patches:[[26,68,.42],[74,124,-.48]]},
 {id:'salt',name:'盐叶岛',form:'sandbars',patches:[[492,63,-.64],[533,125,.64]]},
 {id:'mangrove',name:'红树屿',form:'mud',patches:[[-522,-130,.30],[-525,-113,.32]]},
 {id:'pine',name:'松脊岛',form:'ridges',patches:[[1031,-325,-.82],[988,-368,-.68]]},
 {id:'reef',name:'南礁岛',form:'rim',patches:[[143,1341,.28],[83,1341,-.30]]},
 {id:'cape',name:'黑岬岛',form:'cliffs',patches:[[-940,-448,.74],[-892,-484,-.43]]},
 {id:'west',name:'长风岛',form:'spurs',patches:[[66,980,.04],[76,921,.03]]},
 {id:'east',name:'雾岭岛',form:'basin',patches:[[1031,1771,-.14],[1090,1791,.08]]},
];
const formNames={
 canyon:'珊瑚岩谷',terraces:'沉阶礁',sandbars:'砂洲浅礁',mud:'泥沟礁',
 ridges:'叠脊礁',rim:'弧形环礁',cliffs:'断崖礁',spurs:'放射礁',basin:'盆地礁',
};
const palettes={
 canyon:['canyonRedBranches','canyonFans','canyonChalices','canyonBlueBranches'],
 terraces:['canyonChalices','canyonRedBranches','canyonBlueBranches','scroll'],
 sandbars:['canyonBlueBranches','canyonChalices','canyonRedBranches','lettuce'],
 mud:['canyonChalices','finger','canyonRedBranches','canyonFans'],
 ridges:['canyonRedBranches','canyonFans','canyonBlueBranches','lattice'],
 rim:['canyonRedBranches','canyonChalices','canyonBlueBranches','canyonFans'],
 cliffs:['canyonFans','canyonRedBranches','canyonChalices','canyonBlueBranches'],
 spurs:['canyonFans','canyonBlueBranches','canyonChalices','canyonRedBranches'],
 basin:['canyonChalices','canyonFans','canyonRedBranches','canyonBlueBranches'],
};
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=(a,b,v)=>{
 const t=clamp((v-a)/(b-a));
 return t*t*(3-2*t);
};
const mound=(value,center,span)=>Math.exp(-(((value-center)/span)**2));

function clearance(x,z,route){
 for(let i=1;i<route.length;i++){
  const [px,pz]=route[i-1], [qx,qz]=route[i], dx=qx-px,dz=qz-pz;
  const u=clamp(((x-px)*dx+(z-pz)*dz)/(dx*dx+dz*dz));
  if(Math.hypot(x-px-u*dx,z-pz-u*dz)<16)return false;
 }
 return true;
}
const safeReefCourse=reefCorrection.safe.map(p=>[p.x,p.z]);

// Relief in normalized reef coordinates. Each profile mixes a raised coral
// attachment surface with an adjacent channel, apron or sediment hollow.
function relief(form,u,v){
 switch(form){
  case 'canyon': return 1.8*mound(v,.42,.24)-.45*mound(v,-.2,.25);
  case 'terraces': return 1.7*mound(v,.33,.35)+.9*mound(v,-.53,.22)-.66*mound(v,-.05,.12);
  case 'sandbars': {
   const bands=Math.cos(v*12+u*1.75);
   return .76*bands-.40*mound(v,.16+.12*Math.sin(u*3),.20);
  }
  case 'mud': {
   const groove=v-.22*Math.sin(u*5);
   return -1.28*mound(groove,0,.25)+1.54*mound(groove,-.43,.23)+.93*mound(groove,.48,.21);
  }
  case 'ridges': return 2.6*mound(v+.27*u,.31,.24)+1.65*mound(v-.15*u,-.42,.22)-.59*mound(v,0,.20);
  case 'rim': return 2.2*mound(Math.hypot(u*.73,v),.65,.17)-.78*mound(v,0,.40);
  case 'cliffs': return 3.12*mound(v-.21*u,.45,.32)+.71*mound(v,-.46,.22)-.56*mound(v,.01,.20);
  case 'spurs': return 2.0*mound(v-u*.53,.28,.20)+1.37*mound(v+u*.43,-.5,.24)-.64*mound(v,0,.15);
  case 'basin': return 1.77*mound(Math.hypot(u*.80,v),.75,.19)-1.08*mound(v,0,.32);
 }
}

export function shapeCoastalReefGardens(terrain) {
 const {origin,res,heights,rock,sand,rubble,seagrass}=terrain;
 for(const {form,patches} of districts)for(const [x,z,angle] of patches){
  const cs=Math.cos(angle),sn=Math.sin(angle),reach=21;
  for(let iz=Math.floor(z-reach);iz<z+reach;iz++)for(let ix=Math.floor(x-reach);ix<x+reach;ix++){
   if(ix<origin||iz<origin||ix>=origin+res||iz>=origin+res)continue;
   const wx=ix+.5,wz=iz+.5,ox=wx-x,oz=wz-z;
   const u=(cs*ox+sn*oz)/17, v=(cs*oz-sn*ox)/10;
   const edge=1-smooth(.60,1,Math.hypot(u,v));
   if(edge<.005||!clearance(wx,wz,channel)||!clearance(wx,wz,safeReefCourse))continue;
   const i=(iz-origin)*res+ix-origin,base=heights[i];
   if(base> -2.5||base< -20)continue;
   const detail=.25*Math.sin(3.2*u+9.0*v)+.18*Math.sin(11*u-6*v);
   const offset=edge*(relief(form,u,v)+detail);
   heights[i]=Math.min(-2.5,base+offset);
   const exposure=smooth(.45,1.62,offset), shoal=form==='sandbars'||form==='mud';
   rock[i]=Math.max(rock[i],exposure*(shoal?.37:.87));
   sand[i]=Math.round(sand[i]*(1-exposure*(shoal?.32:.81)));
   rubble[i]=Math.max(rubble[i],Math.round(exposure*(shoal?66:187)));
   seagrass[i]=Math.round(seagrass[i]*(1-exposure*.55));
  }
 }
}

function plant(reef,counts,totals,rng,name,x,z,size,allow){
 const depth=-reef.floorHeightAt(x,z);
 if(depth<2.45||depth>19||!reef.place(name,x,z,rng,{layer:1,size,allow}))return false;
 totals[name]=(totals[name]||0)+1;
 counts[name]=(counts[name]||0)+1;
 return true;
}

export function plantCoastalReefGardens(reef,counts,totals) {
 const rng=mulberry32(530921), sites=[];
 const canyonPalette=palettes.canyon;
 let canyonColonies=0;
 for(const side of [-1,1])for(let s=5;s<34;s+=3.35){
  for(let row=0;row<3;row++)for(let j=0;j<4;j++){
   const at=s+(j-1.5)*.84+(rng()-.5)*.37;
   const distance=side*(3.37+row*1.32+rng()*.70);
   const [x,z]=coralCanyonPoint(at,distance);
   if(inCoralCanyonLane(x,z,.21))continue;
   const bank=side===1?1:0;
   const type=canyonPalette[(Math.floor(s/7)+bank+(row===0?0:row+(j===3?1:0)))%canyonPalette.length];
   if(plant(reef,counts,totals,rng,type,x,z,(row===0?1.26:1.05)+rng()*.69,.72))canyonColonies++;
  }
 }
 const rimRng=mulberry32(498122);
 for(const side of [-1,1])for(let s=8;s<31;s+=1.65){
  const [x,z]=coralCanyonPoint(s,side*(7.3+rimRng()*.78));
  const type=canyonPalette[(Math.floor(s/4)+(side===1?2:0))%canyonPalette.length];
  if(plant(reef,counts,totals,rimRng,type,x,z,.94+rimRng()*.48,.69))canyonColonies++;
 }
 const [cx,cz]=coralCanyonPoint(12);
 sites.push({id:'coral-canyon',sea:'first',name:'初望屿 · 珊瑚岩谷',x:cx,z:cz,count:canyonColonies,canyon:true});
 for(const {id,name,form,patches} of districts){
  const types=palettes[form];
  for(let i=0;i<patches.length;i++){
   const [x,z,angle]=patches[i],cs=Math.cos(angle),sn=Math.sin(angle);
   let count=0;
   // Three groups sit beside one another on each ledge with openings between their tips.
   for(let cluster=-1;cluster<=1;cluster++)for(let j=0;j<18;j++){
    const a=rng()*Math.PI*2, r=Math.sqrt(rng());
    const u=cluster*5.8+Math.cos(a)*r*3.4,v=Math.sin(a)*r*2.35+(cluster?1.9:-1.6);
    const px=x+u*cs-v*sn,pz=z+u*sn+v*cs;
    if(!clearance(px,pz,channel)||!clearance(px,pz,safeReefCourse))continue;
    if(plant(reef,counts,totals,rng,types[(j%7<4?cluster+1:j)%types.length],
     px,pz,.89+rng()*.75,.69))count++;
   }
   if(count)sites.push({id:id+'-coral-'+i,sea:id,name:name+' · '+(id==='first'?'岩谷外礁':formNames[form]),x,z,count});
  }
 }
 return sites;
}
