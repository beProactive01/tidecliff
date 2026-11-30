import {BufferGeometry,Float32BufferAttribute,Mesh,Color} from '../engine/index.js';
import {standard} from '../materials/Materials.js';

// Pairs of slightly splayed toes with two smaller dewclaws. The individual
// impressions follow the actual sloping ground beyond the ranger's sample box.
export function hoofTrail(art){
 const positions=[],colors=[],indices=[],earth=new Color(0x51402e);
 function print(x,z,yaw,w,l){
  const base=positions.length/3;
  for(let j=0;j<=3;j++)for(let k=0;k<16;k++){
   const a=k*Math.PI/8,r=[.03,.63,.84,1][j],u=w*r*Math.cos(a)*(1-.17*Math.sin(a)),v=l*r*Math.sin(a);
   const X=x+u*Math.cos(yaw)+v*Math.sin(yaw),Z=z-u*Math.sin(yaw)+v*Math.cos(yaw);
   positions.push(X,art.ground(X,Z)+[.009,.010,.019,.010][j],Z);
   const shade=[.58,.74,1.21,.95][j];colors.push(earth.r*shade,earth.g*shade,earth.b*shade);
   if(j<3){const a=base+j*16+k,b=base+j*16+(k+1)%16;indices.push(a,a+16,b,b,a+16,b+16);}
  }
 }
 const yaw=-2.20;
 for(let i=0;i<9;i++){
  const x=-76.8-i*.51+(i%2?-.07:.07),z=-162.6-i*.32;
  for(const side of [-1,1]){
   print(x+side*.027,z-side*.033,yaw+side*.12,.034,.064);
   if(i%3!==1)print(x+.060+side*.041,z+.038-side*.036,yaw,.014,.020);
  }
 }
 const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(positions,3));geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const m=new Mesh(geo,standard({name:'湿泥双趾蹄迹',vertexColors:true,side:'double',roughness:.91}));m.receiveShadow=true;art.app.scene.add(m);return m;
}
