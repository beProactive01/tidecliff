// A rolling window of world-anchored shoals. A surviving cell keeps its live
// simulation when the player crosses a boundary; only the strip behind is reused.
import {mulberry32} from '../util/Noise.js';
import {islands,coast,islandAt} from './Archipelago.js';
import {fishTypes} from './ReefLife.js';

const spacing=28, width=7, margin=Math.floor(width/2);
const mod=(i,n)=>((i%n)+n)%n;
const layers=[
 {types:['schooljack','pompano'],count:18,depth:[.964,.996],mode:'school'},
 {types:['dolphinfish'],count:3,depth:[.985,.999],mode:'jumper'},
 {types:['kingfish','yellowtail'],count:9,depth:[.69,.78],mode:'school'},
 {types:['kingfish','schooljack','barracuda'],count:12,depth:[.46,.54],mode:'school'},
 {types:['yellowtail','kingfish'],count:9,depth:[.22,.29],mode:'school'},
 {types:['flounder','eagleRay','grouper'],count:5,depth:[.012,.042]}
];

// Upper shoals, midwater schools and bottom residents use three of the same
// pool slots as the deep-water population. The other slots stay asleep.
const coastalLayers={
 0:{depth:[.68,.9],sand:['mullet','pompano'],reef:['sergeant','yellowtail'],count:8},
 3:{depth:[.40,.57],sand:['schooljack','yellowtail'],reef:['greysnapper','yellowtail'],count:6},
 5:{depth:[.08,.22],sand:['frenchgrunt','flounder'],reef:['parrot','angel','frenchgrunt'],count:4}
};
const shoreProbes=[[0,0],[-.27,-.25],[.27,.25],[-.27,.25],[.27,-.25]];
const cellKey=(x,z)=>x+','+z;

const adultLengths={
 schooljack:[.42,.76],pompano:[.38,.62],yellowtail:[.48,.85],flounder:[.36,.61],
 dolphinfish:[1.05,1.65],kingfish:[.9,1.55]
};

export class OpenSea {
 constructor(fish,behaviour){
  this.fish=fish;this.first=fish.n;this.owners=[];this.tiles=[];
  this.species=layers.map(layer=>layer.types.map(type=>{
   const sp=behaviour[type];
   return {...sp,length:adultLengths[type]||sp.length,mode:layer.mode||sp.mode,depth:layer.depth,homeRadius:9};
  }));
  this.shoreSpecies={};
  for(const [level,layer] of Object.entries(coastalLayers)){
   const profiles={};
   for(const type of [...layer.sand,...layer.reef]){
    const sp=behaviour[type];
    profiles[type]={...sp,depth:layer.depth,homeRadius:5,minDepth:.85};
   }
   this.shoreSpecies[level]=profiles;
  }
  for(let i=0;i<width*width;i++){
   const groups=layers.map((layer,level)=>{
    const g=fish.addGroup(layer.types[0],layer.count,{x:0,z:0,r:6,band:[8,500]});
    g.ocean=true;g.resident=false;
    for(let j=0;j<layer.count;j++)this.owners.push(g);
    return g;
   });
   this.tiles.push({groups});
  }
 }
 key(i){
  if(i<this.first||i>=this.first+this.owners.length)return 'fish-'+i;
  const g=this.owners[i-this.first];
  return g?.resident && i<g.offset+g.count ? g.populationPrefix+(i-g.offset) : undefined;
 }
 // The mainland and the eight island shelves already have authored residents.
 // Index their permanent homes once, after FishSchools has finished placing them.
 indexHomes(){
  this.homes=new Map();
  for(const g of this.fish.groups){
   if(g.ocean || ['escort','remora'].includes(g.sp.mode) || g.sp.length[1]<.15)continue;
   const key=cellKey(Math.floor(g.home.x/spacing),Math.floor(g.home.z/spacing));
   let homes=this.homes.get(key);
   if(!homes)this.homes.set(key,homes=[]);
   homes.push(g.home);
  }
 }
 hasHome(x,y,z){
  const ix=Math.floor(x/spacing),iz=Math.floor(z/spacing);
  for(let j=iz-1;j<=iz+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const homes=this.homes.get(cellKey(i,j));
   if(homes?.some(p=>Math.abs(p.y-y)<5 && (p.x-x)**2+(p.z-z)**2<14**2))return true;
  }
  return false;
 }
 shoreAnchor(wx,wz){
  const f=this.fish,t=f.terrain;
  for(const [dx,dz] of shoreProbes){
   const x=wx+dx*spacing,z=wz+dz*spacing;
   const bottom=t.heightAt(x,z);
   if(bottom> -1.5 || islandAt(x,z,-5))continue;
   const floor=f.floorAt(x,z), depth=-Math.max(bottom,floor);
   if(depth<1.5)continue;
   const i=Math.floor((x-t.origin)/t.texel),j=Math.floor((z-t.origin)/t.texel);
   const reef=floor>bottom+.3 || (i>=0&&j>=0&&i<t.res&&j<t.res&&t.rubble?.[j*t.res+i]>64);
   return {x,z,depth,reef};
  }
 }
 update(p){
  if(!p)return;
  const cx=Math.floor(p.x/spacing),cz=Math.floor(p.z/spacing);
  if(this.cx===cx&&this.cz===cz)return;
  this.cx=cx;this.cz=cz;
  if(!this.homes)this.indexHomes();
  for(let z=cz-margin;z<=cz+margin;z++)for(let x=cx-margin;x<=cx+margin;x++){
   const tile=this.tiles[mod(z,width)*width+mod(x,width)];
   if(tile.x===x&&tile.z===z)continue;
   tile.x=x;tile.z=z;
   const rng=mulberry32(Math.imul(x,73856093)^Math.imul(z,19349663)^0x9ef734);
   const wx=(x+.32+rng()*.36)*spacing,wz=(z+.32+rng()*.36)*spacing;
   const depth=-this.fish.terrain.heightAt(wx,wz);
   const offshore=depth>12&&(depth>=46||islands.every(a=>coast(a,wx,wz)<-85));
   const shore=offshore?null:this.shoreAnchor(wx,wz);
   tile.groups.forEach((g,level)=>{
    g.active=false;g.resident=false;
    let px,pz;
    if(!offshore){
     const layer=coastalLayers[level];
     if(!shore || !layer || (level===3&&shore.depth<21) || (level===5&&shore.depth<7))return;
     px=shore.x;pz=shore.z;
     const types=shore.reef?layer.reef:layer.sand;
     const type=types[Math.floor(rng()*types.length)];
     g.sp=this.shoreSpecies[level][type];
     if(this.hasHome(px,this.fish.depthFor(g.sp,px,pz,.5),pz))return;
     g.count=type==='flounder'?1:Math.ceil(layer.count*(.57+rng()*.43));
     g.populationPrefix='shore/'+x+'/'+z+'/'+level+'/';
     g.zone.band[0]=1.2;
    }else{
     // In shallower passages leave space between predators and midwater shoals.
     if((level===1&&rng()<.45)||(depth<32&&(level===2||level===4)))return;
     px=wx+(rng()-.5)*7;pz=wz+(rng()-.5)*7;
     if(this.fish.depthAt(px,pz)<10)return;
     const options=this.species[level];
     g.sp=options[Math.floor(rng()*options.length)];
     g.count=level===1||g.sp.model==='eagleRay'||g.sp.model==='barracuda'?1+Math.floor(rng()*2):
      Math.ceil(layers[level].count*(.62+rng()*.38));
     g.populationPrefix='sea/'+x+'/'+z+'/'+level+'/';
     g.zone.band[0]=8;
    }
    g.surveyId=fishTypes.indexOf(g.sp.model);
    g.resident=true;g.zone.x=px;g.zone.z=pz;g.home.set(px,0,pz);
    g.rng=mulberry32(Math.floor(rng()*0x100000000));
    g.spin=g.rng()<.5?-1:1;g.timer=0;g.alarm=0;g.rest=0;g.radius=4;
    g.jumpTimer=1.5+g.rng()*7;
    const start=g.offset,end=start+g.count,f=this.fish;
    f.floorC.fill(-1000,start,end);f.shallowC.fill(0,start,end);
    f.bend.fill(0,start,end);f.roll.fill(0,start,end);f.panic.fill(0,start,end);f.jump.fill(0,start,end);
    f.initGroup(g);
   });
  }
 }
}
