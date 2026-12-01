import {surfaceNets} from '../world/terrain/SurfaceNets.js';

// South Reef uses the density/Surface Nets pipeline from Abyssal Garden.
// Its original layout parameters here describe the banks on either side of
// Tidewater's salvage route. The 2D terrain stores the highest surface for
// swimming, boat clearance, the chart and the terrain shadow cache.
export const reefVolumeBounds = { west: -108, east: -43, north: 2009, south: 2045, bottom: -38 };
export const coralCanyonBounds = { west: 18, east: 55, north: 549, south: 588, bottom: -26 };
const contains = ({west,east,north,south}) =>
 `(p.x >= ${west}.0 && p.x < ${east}.0 && p.z >= ${north}.0 && p.z < ${south}.0)`;
export const reefVolumeMask = /* wgsl */`
fn reefVolumeHere(p: vec3f) -> bool {
 return p.y < -.9 && (${contains(reefVolumeBounds)} || ${contains(coralCanyonBounds)});
}
`;

const clamp = v => Math.min(1, Math.max(0, v));
const smooth = (a,b,v) => {
 const t = clamp((v-a)/(b-a));
 return t*t*(3-2*t);
};
// Polynomial smooth union and intersection, as in Abyssal Garden's W_DENS.
function union(a,b,r) {
 const blend = Math.max(r-Math.abs(a-b),0)/r;
 return Math.max(a,b)+blend*blend*r*.25;
}
const intersect = (a,b,r) => -union(-a,-b,r);

export function buildSunkenReefVolume(terrain, profile, bounds=reefVolumeBounds) {
 const {west,east,north,south,bottom} = bounds;
 const step=.42, top=1;
 const sx = west-2*step, sz = north-2*step;
 const nx = Math.ceil((east-sx)/step)+3, ny = Math.ceil((top-bottom)/step)+1;
 const nz = Math.ceil((south-sz)/step)+3;
 const density = new Float32Array(nx*ny*nz), heights = new Float32Array(nx*nz);
 const stone = new Float32Array(nx*nz);
 for (let k=0;k<nz;k++) for (let i=0;i<nx;i++) {
  const x=sx+i*step, z=sz+k*step, ground=terrain.heightAt(x,z);
  const h=profile(x,z);
  const margin=Math.min(x-west,east-x,z-north,south-z);
  const envelope=smooth(-.25,3.8,margin)*h.strength;
  const face=h.distance-h.width;
  // An undercut rock shoulder with a second shelf behind it. The two
  // signed volumes meet the bed and one another continuously.
  const broken = .74*Math.sin(h.along*.53+h.side*.8)+.23*Math.cos(h.along*1.51);
  const outer = smooth(17,11,h.distance);
  const cap = Math.min(-2.25,Math.max(ground,h.axisFloor+5.55+1.25*Math.sin(h.along*.32+h.side)+broken));
  const ledge=Math.min(cap-.45,ground+3.1+1.25*Math.sin(h.along*.26+h.side*2.1));
  let freshTop=ground;
  let previous=1;
  for(let j=0;j<ny;j++){
   const y=bottom+j*step, bed=ground-y;
   const progress=clamp((y-ground)/Math.max(1,cap-ground));
   const wall=face-1.86+.57*broken+1.50*smooth(.33,.88,progress)-.85*smooth(.05,.53,progress)*(1-smooth(.53,.84,progress));
   const terrace=intersect(wall,cap-y,1.38);
   const shelf=intersect(face-.48+.24*broken+.38*Math.sin(y*.92+h.along*.74),ledge-y,.86);
   const layering = .30*Math.sin(y*5.05+.22*h.along+.17*h.distance)+.19*Math.sin(x*3.8+z*2.9+y*1.77);
   const crest = union(terrace,shelf,.67)+layering;
   const bank = union(bed,crest,1.18);
   // Preserve the open center of the swim lane and join the island shelf
   // gradually at the edge of the bounded 3D patch.
   const weight=envelope*outer*smooth(-.65,.88,face);
   const sandRelief= Math.sin(h.along*1.37+h.distance*.54)*.15+Math.sin(x*1.18-z*1.36)*.11;
   const value=Math.min(Math.max(-1.8,ground)-y,bed+(bank-bed)*weight+envelope*(1-weight)*sandRelief);
   density[i+nx*(j+ny*k)]=value;
   if(j&&previous>0&&value<=0)freshTop=y-step+step*previous/(previous-value);
   previous=value;
  }
  heights[i+nx*k]=freshTop;
  stone[i+nx*k]=smooth(.45,2.0,freshTop-ground);
 }
 const mesh=surfaceNets(density,nx,ny,nz);
 for(let i=0;i<mesh.pos.length;i+=3){
  mesh.pos[i]=sx+mesh.pos[i]*step;
  mesh.pos[i+1]=bottom+mesh.pos[i+1]*step;
  mesh.pos[i+2]=sz+mesh.pos[i+2]*step;
 }
 function sample(grid,x,z){
  const u=(x-sx)/step,v=(z-sz)/step,i=Math.floor(u),k=Math.floor(v);
  const a=u-i,b=v-k,n=i+nx*k;
  return (grid[n]+(grid[n+1]-grid[n])*a)*(1-b)+(grid[n+nx]+(grid[n+nx+1]-grid[n+nx])*a)*b;
 }
 return {mesh, floor:(x,z)=>sample(heights,x,z), rock:(x,z)=>sample(stone,x,z)};
}
