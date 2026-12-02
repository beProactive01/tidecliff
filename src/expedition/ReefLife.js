import {shelfPatches} from './Shelf.js';
import {mulberry32} from '../util/Noise.js';
import {reefHabitats} from './ReefHabitats.js';
import {coralCanyonPoint} from './CoralCanyon.js';
import {landings} from './Trails.js';
// Native Tidewater fish anatomy, swimming, school cohesion and LODs. Each additional profile
// adjusts its cross sections, eye, tail and swimming niche before the instanced batches are built.
export const fishTypes=['silverside','schooljack','pompano','mullet','frenchgrunt','grunt','yellowtail','greysnapper','wrasse','parrot','territorial','sergeant','goby','flounder','squirrel','angel','grouper','tarpon','barracuda','dolphinfish','kingfish','eagleRay','turtle'];
const variants=[
 ['schooljack','jack','jack',.84,.85,.90,.12,'school',[.17,.29]],
 ['pompano','jack','jack',1.38,.87,1.19,.11,'school',[.19,.34]],
 ['frenchgrunt','grunt','grunt',1.15,1.10,.91,.15,'mill',[.18,.30]],
 ['greysnapper','redSnapper','yellowtail',.90,1.12,.88,.16,'school',[.24,.45]],
 ['territorial','chromis','sergeant',1.15,.96,.87,.21,'hover',[.07,.13]],
 ['goby','wrasse','wrasse',.72,1.50,.60,.10,'forage',[.035,.075]],
 ['flounder','grouper','grouper',.32,2.80,.73,.09,'lurk',[.19,.32]],
 ['squirrel','grunt','grunt',1.34,1.08,.79,.18,'lurk',[.14,.22]],
 ['dolphinfish','mahi','tarpon',1.14,.93,1.04,.13,'cruise',[.85,1.36]],
 ['kingfish','tuna','tarpon',.68,.70,.95,.12,'cruise',[.75,1.40]]
];
export function coastalProfiles(anatomy,behaviour){
 for(const [key,base,swim,depth,width,tail,eye,mode,length] of variants){
  const s=structuredClone(anatomy[base]);s.top=s.top.map(([u,h])=>[u,h*depth]);s.bot=s.bot.map(([u,h])=>[u,h*depth]);s.wid=s.wid.map(([u,w])=>[u,w*width]);s.caudal.span*=tail;s.eye.u=eye;
  if(key==='squirrel')s.eye.r*=1.55;if(key==='flounder'){s.pectoral.len*=.66;s.dorsal[0].from=.18;s.dorsal[0].to=.76;}
  anatomy[key]=s;behaviour[key]={...behaviour[swim],model:key,mode,length,depth:['goby','flounder'].includes(key)?[.01,.07]:behaviour[swim].depth};
 }
 behaviour.clownfish={...behaviour.sergeant,model:'clownfish',length:[.095,.15],homeRadius:1.1,depth:[.04,.16]};
 behaviour.butterflyfish={...behaviour.angel,model:'butterflyfish',length:[.16,.24],depth:[.09,.32]};
 behaviour.nurseshark={...behaviour.grouper,model:'nurseshark',length:[1.65,2.25],mode:'cruise',cruise:.20,depth:[.035,.09],amp:.055,homeRadius:5};
 behaviour.blacktip={...behaviour.tarpon,model:'blacktip',length:[1.45,1.95],cruise:.66,depth:[.33,.58],minDepth:3.5,homeRadius:12};
}
export function populateCoasts(schools){
 const northReef=[-35,2024],tidalCreek=[-558,-131],saltLagoon=[495,79],westHead=[-269,375],eastDeep=[1595,1490];
 const open=[[0,560],saltLagoon,[55,490],tidalCreek,[30,427],[-27,429],northReef,[-68,486],
  [-56,517],[-35,549],[46,540],[27,550],[15,548],saltLagoon,northReef,[-52,531],westHead,eastDeep,
  [51,560],westHead,eastDeep,[58,553],[37,553],northReef];
 for(const [i,type] of [...fishTypes,'nurseshark'].entries()){
  // Survey stations are in open water off the starting island, the bay and salt marsh.
  let [x,z]=open[i];const wanted=i>=16&&i<=20?7:i<3?3:1.3;
  // Anchor the school on navigable water at its named coast, including after terrain revisions.
  if(schools.terrain.heightAt(x,z)>-wanted){let found=false;for(let r=3;r<=250&&!found;r+=5)for(let k=0;k<12;k++){
   const nx=x+r*Math.cos(k*Math.PI/6),nz=z+r*Math.sin(k*Math.PI/6);
   if(schools.terrain.heightAt(nx,nz)<-wanted){x=nx;z=nz;found=true;break;}
  }}
  const g=schools.addGroup(type,i<12?5+(i%4)*2:i<16?3:1,{x,z,r:i<16?4:8,band:[0,200]});g.surveyId=i===23?24:i;
 }
 // Small schools shelter at different heights on the shoulders of the reef.
 for(const [type,count,x,z] of [['chromis',16,-1,546],['sergeant',9,5,548],
  ['yellowtail',12,33,552],['angel',2,-5,554],['chromis',14,-34,2015],
  ['sergeant',10,490,78],['wrasse',5,-553,-132]]){
  if(schools.terrain.heightAt(x,z)<-2)schools.addGroup(type,count,{x,z,r:2.4,band:[0,200]});
 }
 // New schools are appended after the original fish so saved survey indices stay valid.
 for(const bank of reefHabitats(schools.terrain)){
  const {zone,sector,x,z}=bank;
  const choices=zone==='crest'?['sergeant','schooljack','silverside','wrasse']:zone==='slope'?['yellowtail','frenchgrunt','parrot','greysnapper']:['grouper','angel','barracuda','squirrel'];
  const type=choices[sector%choices.length];
  const count=zone==='crest'?9+sector%8:zone==='slope'?6+sector%5:2+sector%2;
  const group=schools.addGroup(type,count,{x,z,r:zone==='wall'?3.8:2.4,band:[0,300]});
  group.surveyId=fishTypes.indexOf(type);
 }
 // Reef residents stay close to shelter; the silver school crosses the sand above them.
 for(const [type,count,x,z] of [['schooljack',20,6,550],['yellowtail',13,35,550],['sergeant',8,38,556],['angel',3,-7,552]]){
  if(schools.terrain.heightAt(x,z)>-2.6)continue;
  const g=schools.addGroup(type,count,{x,z,r:2.7,band:[0,180]});g.surveyId=fishTypes.indexOf(type);
 }
 populateShelfSchools(schools);
 // Append to preserve fixed fish IDs in existing saves. The south beach has a short dive
 // from the sheltered crest out to patrolling sharks; other islands repeat that gradient.
 for(const {zone,sector,x,z,angle} of reefHabitats(schools.terrain)){
  if(sector!==0&&sector!==3)continue;
  const band=[2,45];
  if(zone==='crest')schools.addGroup('clownfish',4,{x,z,r:1.4,band});
  if(zone==='slope'){
   schools.addGroup('butterflyfish',3,{x,z,r:2.6,band});
   if(!sector)schools.addGroup('nurseshark',1,{x,z,r:4,band});
  }
  if(zone==='wall'&&!sector){
   const path=[-12,-6,0,6,12].map(t=>[x-t*Math.sin(angle),z+t*Math.cos(angle)])
    .filter(([px,pz])=>schools.depthAt(px,pz)>5 && schools.floorAt(px,pz)<-4);
   schools.addGroup('blacktip',1,{x,z,r:9,band,path});
  }
 }
 for(const [x,z] of [[5,577],[-48,2027]]){
  const resident=schools.addGroup('manta',1,{x,z,r:8,band:[5,200]});
  resident.surveyId=82;
 }
}

// Append residents after the fixed survey and open-sea populations so existing
// save indices stay stable. Small reef fish use separate heights and territories.
export function populateCoralGardenFish(schools,gardens,behaviour){
 function add(site,type,count,x,z,depth,homeRadius,mode){
  const zone={x,z,r:homeRadius,band:[2.4,25]};
  if(!schools.fits(behaviour[type],zone,x,z))return;
  const group=schools.addGroup(type,count,zone);
  group.sp={...group.sp,depth,homeRadius,mode:mode??group.sp.mode};
  group.coralGarden=site.id;
  return group;
 }
 for(const [i,site] of gardens.entries()){
  const {x,z}=site;
  if(site.canyon){
   for(const [s,offset,type,count,depth,r,mode] of [
    [6.7,2.1,'clownfish',4,[.11,.24],1.3],
    [10.5,-3.8,'butterflyfish',5,[.21,.43],2.8],
    [13.8,.7,'chromis',15,[.35,.58],3.0,'school'],
    [17.2,-.5,'frenchgrunt',14,[.23,.39],2.8,'school'],
    [20.2,3.7,'parrot',3,[.15,.28],2.7],
    [23.4,.4,'butterflyfish',6,[.18,.34],2.8],
    [26.1,-1.2,'tang',8,[.32,.55],2.8],
    [29.8,.3,'chromis',17,[.42,.62],3.5,'school'],
    [32.9,2.0,'sergeant',8,[.34,.56],2.5],
   ]){
    const [px,pz]=coralCanyonPoint(s,offset);
    add(site,type,count,px,pz,depth,r,mode);
   }
   continue;
  }
  const schooling=i%3===0?'chromis':i%3===1?'frenchgrunt':'sergeant';
  add(site,schooling,10+i%5,x,z,[.30,.59],3.1,'school');
  add(site,'butterflyfish',4,x+2.2,z-1.2,[.16,.36],2.6);
  add(site,['clownfish','tang','parrot','wrasse'][i%4],4,x-2.6,z+1.6,[.09,.25],1.8);
 }
 // Put schools within a short swim of the landings themselves, including places
 // where the closest established reef habitat lies on the far side of the island.
 for(const [i,dock] of [{id:'port-dock',x:54,z:40,dx:0,dz:1},...landings()].entries()){
  const {id,x,z,dx,dz}=dock;
  for(const [side,min,max,type,count,depth] of [
   [-1,2.9,6.5,i%2?'sergeant':'frenchgrunt',14,[.35,.62]],
   [1,2.6,7.0,'butterflyfish',7,[.24,.53]],
   [0,5.0,10.5,i%2?'tang':'parrot',8,[.17,.41]],
  ]){
   for(let across=6;across<=18;across+=4){
    let found=false;
    for(let out=6;out<=54;out+=2){
     const px=x+dx*out-dz*side*across,pz=z+dz*out+dx*side*across;
     const wet=-schools.floorAt(px,pz);
     if(wet<min||wet>max)continue;
     if(add({id},type,count,px,pz,depth,side===0?3.6:2.9,type==='frenchgrunt'||type==='sergeant'?'school':undefined)){
      found=true;
      break;
     }
    }
    if(found||side===0)break;
   }
  }
 }
 // Shallow shoals on both sides of the long pier, between the beach and the deeper reef.
 for(const [x,z,type,count] of [[62,-23,'silverside',17],[49,-16,'silverside',14],
  [62,-9,'mullet',8],[49,-3,'silverside',16],[62,4,'sergeant',9],[48,10,'mullet',8]]){
  const zone={x,z,r:2.2,band:[.85,5]};
  const sp={...behaviour[type],homeRadius:2.8,breakerFactor:.25,minDepth:type==='silverside'?.44:.70,
   length:type==='silverside'?[.11,.16]:behaviour[type].length,depth:[.56,.83]};
  if(!schools.fits(sp,zone,x,z))continue;
  const g=schools.addGroup(type,count,zone);g.sp=sp;g.coralGarden='harbor-shallows';
 }

}

function populateShelfSchools(schools){
 const rng=mulberry32(87051),residents=['sergeant','frenchgrunt','wrasse','yellowtail','schooljack'];
 const original=schools.groups.slice();
 function add(type,n,x,z,r,layer){
  const g=schools.addGroup(type,n,{x,z,r,band:[0,240]});
  if(layer)g.sp={...g.sp,depth:layer};
  g.surveyId=fishTypes.indexOf(type);return g;
 }
 // Append new groups after legacy populations: saved catches keep their original indices.
 for(const g of original){
  const {x,z}=g.home,depth=-schools.terrain.heightAt(x,z);
  if(depth<1.2||depth>23||['escort','remora'].includes(g.sp.mode))continue;
  const n=Math.max(5,g.count);
  for(let left=n*3;left>0;){
   const a=rng()*2*Math.PI,r=2+rng()*3,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
   const count=Math.min(left,Math.max(9,Math.min(n,26)));
   const wet=schools.terrain.heightAt(px,pz)<-1.5;
   add(residents[Math.floor(rng()*residents.length)],count,wet?px:x,wet?pz:z,3);
   left-=count;
  }
 }
 // Different heights make both the bottom route and a crossing at snorkel depth inhabited.
 for(const {x,z,depth,lane} of shelfPatches(schools.terrain)){
  const kind=lane<2?residents[Math.floor(rng()*residents.length)]:rng()<.50?'yellowtail':'schooljack';
  const upper=rng()<.53;
  add(kind,7+Math.floor(rng()*9),x,z,3.4,upper?[.62,.91]:[.035,.22]);
  if(depth>13&&rng()<.32)add(upper?'grunt':'pompano',6+Math.floor(rng()*7),x+1.7,z-1.2,3,upper?[.04,.18]:[.68,.94]);
 }
}
