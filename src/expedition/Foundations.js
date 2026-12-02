// Level the working floor and feather it into the surrounding hillside. The packed
// footprint also feeds the native vegetation scatter and grass-cover texture.
const sites=[
 {x:-67,z:492,w:7,d:5,fall:2.5},{x:-139,z:498,w:2,d:2,fall:1.5},{x:-83,z:444,w:2,d:2,fall:2},
 {x:635,z:13,w:20,d:16,fall:4,grade:.004},
 {x:586,z:-37,w:6,d:6,fall:2.5},
 // Clear and grade the full rotated four-pier mill footprint, including the waterwheel.
 {x:1364,z:-667,w:12,d:11,fall:4.5},
 {x:-106,z:-250,w:5,d:5,fall:2.5},{x:-1234,z:-871,w:6,d:6,fall:3},
 {x:-298,z:918,w:5,d:6,fall:3},{x:-1020,z:820,w:5,d:6,fall:3},
 {x:1087,z:1468,w:4,d:4,fall:3},{x:1238,z:786,w:4,d:5,fall:3}
];
export function layFoundations(t){
 for(const site of sites){
  const {x,z,w,d,fall}=site,y=t.heightAt(x,z);
  for(let j=Math.floor(z-d/2-fall);j<=z+d/2+fall;j++)for(let i=Math.floor(x-w/2-fall);i<=x+w/2+fall;i++){
   const dx=i+.5-x,dz=j+.5-z;
   const away=Math.hypot(Math.max(0,Math.abs(dx)-w/2),Math.max(0,Math.abs(dz)-d/2));
   if(away>=fall)continue;
   const f=1-away/fall,alpha=f*f*(3-2*f),key=(j-t.origin)*t.res+i-t.origin;
   t.heights[key]+=(y+(site.grade||0)*dz-t.heights[key])*alpha;
   t.path[key]=Math.max(t.path[key],Math.round(alpha*250));
   t.rock[key]*=1-alpha;
  }
 }
}
