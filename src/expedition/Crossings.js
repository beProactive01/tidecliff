// The old stone abutments accept a seven-metre deck. The inset leaves solid ground at both ends.
export const crossings=[
 {name:'老柏谷断桥',x:-71,z:-193,yaw:-.8},
 {name:'西岭驮道',x:-823,z:818,yaw:.36},
 {name:'雾岭分水沟',x:1165,z:1193,yaw:1.1}
];
export function spanAt(p){return crossings.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<4.8);}
export function cutCrossings(t){
 for(const span of crossings){
  const {x,z,yaw}=span,s=Math.sin(yaw),c=Math.cos(yaw);
  const apron=(t.heightAt(x-s*4,z-c*4)+t.heightAt(x+s*4,z+c*4))*.5;
  for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
   const wx=x+i+.5,wz=z+j+.5;
   const along=Math.abs((wx-x)*s+(wz-z)*c),across=Math.abs((wx-x)*c-(wz-z)*s);
   if(along>5.5||across>6.8)continue;
   const weight=Math.min(1,(5.5-along)/1.5,(6.8-across)/1.5),depth=3.8*Math.max(0,Math.min(1,(3.3-along)/1.15));
   const k=Math.floor(wz-t.origin)*t.res+Math.floor(wx-t.origin);
   t.heights[k]+=(apron-depth-t.heights[k])*weight;t.rock[k]=Math.max(t.rock[k],weight*.58);
  }
 }
}
