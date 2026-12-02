// Original coastal gathering props, modelled in metres. All surfaces feed the shared stall-kit
// vertex-colour material: roughness is packed per vertex, so a whole gathering site is one draw.
import {BufferGeometry,Color,Float32BufferAttribute,IcosahedronGeometry,Vector3} from '../engine/index.js';
import {LAYER,Shapes,place} from '../game/StallKit.js';

const tau=2*Math.PI;
const vec=(x,y,z)=>new Vector3(x,y,z);
const palette=new Map();
function tint(hex,value=1){
 if(!palette.has(hex))palette.set(hex,new Color(hex));
 const c=palette.get(hex);return [c.r*value,c.g*value,c.b*value];
}

// Parametric sheets with a real fold or corrugation. Derivatives share the same shape
// as the mesh, including along its open edges. Kit materials cull their back faces.
function patch(k,rows,cols,shape,paint,rough,reverse=false,layer=LAYER.PLAIN,uvScale=[1,1]){
 const start=k.pos.length/3;
 for(let row=0;row<=rows;row++)for(let col=0;col<=cols;col++){
  const u=row/rows,v=col/cols,eps=.0001,p=shape(u,v);
  const du=shape(Math.min(1,u+eps),v).sub(shape(Math.max(0,u-eps),v));
  const dv=shape(u,Math.min(1,v+eps)).sub(shape(u,Math.max(0,v-eps)));
  const n=du.cross(dv).normalize();if(reverse)n.negate();
  k._vert(p,n,[u*uvScale[0],v*uvScale[1]],paint(u,v),layer,[rough,0]);
  if(row===rows||col===cols)continue;
  const a=start+row*(cols+1)+col,b=a+1,c=a+cols+1,d=c+1;
  if(reverse)k.idx.push(a,b,c,b,d,c);else k.idx.push(a,c,b,b,c,d);
 }
}

function stem(k,path,radius,paint,{sides=8,rings=5,rough=.82,end=0xa58b65,furrow=0,layer=LAYER.PLAIN,uvScale=[1,1]}={}){
 const up=vec(0,1,0),axis=path(1).sub(path(0)).normalize();
 const side=axis.clone().cross(Math.abs(axis.y)>.9?vec(1,0,0):up).normalize();
 const top=side.clone().cross(axis).normalize();
 const surface=(u,v)=>{
  const a=tau*v,r=radius(u)*(1+furrow*Math.sin(6*a+3*u)+.04*Math.sin(3*a-u));
  const split=furrow*radius(u)*3*(Math.sin(a*5+2)+.6*Math.cos(3*a))*Math.pow(Math.abs(2*u-1),6);
  return path(u).addScaledVector(axis,split).addScaledVector(side,r*Math.cos(a)).addScaledVector(top,r*Math.sin(a));
 };
 patch(k,rings,sides,surface,paint,rough,false,layer,uvScale);
 for(const u of [0,1]){
  const n=axis.clone().multiplyScalar(u===0?-1:1),col=tint(end),center=k._vert(path(u),n,[.5,.5],col,LAYER.PLAIN,[rough,0]);
  for(let j=0;j<sides;j++)k._vert(surface(u,j/sides),n,[.5+.5*Math.cos(tau*j/sides),.5+.5*Math.sin(tau*j/sides)],col,LAYER.PLAIN,[rough,0]);
  for(let j=0;j<sides;j++){const a=center+1+j,b=center+1+(j+1)%sides;if(u===0)k.idx.push(center,a,b);else k.idx.push(center,b,a);}
 }
}

function drift(k){
 const main=0xb7a17d,washed=0xc6b599;
 // Two limbs in a tide line; a root spur and a torn side branch break their outlines.
 const limbs=[[-.92,.095,-.13,1.83,.25,.18,.080],[-.48,.066,.49,1.19,-.46,.08,.054],[-.19,.053,-.58,.99,.02,.14,.043]];
 for(const [x,y,z,len,angle,bend,r] of limbs){
  k.findStarts.push(k.pos.length/3);
  const dx=Math.cos(angle),dz=Math.sin(angle),phase=3*k.rnd();
  const path=t=>{
   const bow=bend*Math.sin(t*4+phase)+.04*Math.sin(8*t+phase);
   return vec(x+dx*len*t-dz*bow,y+.045*Math.sin(4*t+phase)+.018*t,z+dz*len*t+dx*bow);
  };
  const wood=(u,v)=>tint(v>.37&&v<.72?washed:main,.79+.20*Math.sin(tau*v*5+.8*u)+.12*Math.cos(tau*v*2-u));
  stem(k,path,t=>r*(1.17-.56*t+.15*Math.cos(7*t)),wood,{rings:11,sides:18,furrow:.08,layer:LAYER.DRIFTWOOD});
  const fork=path(.30+.19*k.rnd()),a=angle-.63-.58*k.rnd();
  stem(k,t=>fork.clone().add(vec(.45*len*Math.cos(a)*t,.13*Math.sin(1.6*t),.39*len*Math.sin(a)*t)),t=>r*(.67-.51*t),wood,{rings:5,sides:10,furrow:.08,layer:LAYER.DRIFTWOOD});
  const knot=path(.71);
  stem(k,t=>knot.clone().add(vec(-dz*.14*t,.085*t,dx*.14*t)),t=>r*(.72-.38*t),wood,{rings:3,sides:8,furrow:.07,layer:LAYER.DRIFTWOOD});
 }
}

function shells(k){
 const pieces=[[0,0,.7,.27,true],[-.34,.18,2.55,.22,false],[.38,.14,-.9,.19,true],[-.18,-.29,2.9,.16,true],[.24,-.36,1.8,.14,false],[-.52,-.13,1.4,.11,false]];
 for(const [x,z,yaw,size,cupped] of pieces){
  k.findStarts.push(k.pos.length/3);
  const ca=Math.cos(yaw),sa=Math.sin(yaw);
  // Each valve fans out from the hinge. The lip scallops follow the same ribs as the back.
  const valve=(u,v)=>{
   const a=(v-.5)*2.75,rib=Math.cos(tau*12*v);
   const r=.055+.945*u,ww=(.91+.09*Math.cos(a))*(1+.022*rib*u);
   const sx=size*r*ww*Math.sin(a),sz=size*r*ww*Math.cos(a);
   const arch=.29*Math.sin(u*Math.PI)*(.4+.6*Math.cos(a))+.032*u*rib;
   return vec(x+sx*ca+sz*sa,size*(cupped?.126+.24*u-arch*.65:.05+arch),z-sx*sa+sz*ca);
  };
  const outer=(u,v)=>tint(u<.25?0xa77861:0xd5ad86,.80+.14*Math.cos(tau*12*v)+.09*Math.cos(u*23));
  const inner=(u,v)=>tint(u>.87?0xe3c7b1:0xeae2d2,.94+.04*Math.cos(tau*12*v)+.02*Math.sin(u*15));
  patch(k,5,36,valve,cupped?inner:outer,cupped?.32:.69);
  patch(k,5,36,(u,v)=>valve(u,v).add(vec(0,-size*.016,0)),cupped?outer:inner,cupped?.69:.32,true);
  patch(k,36,1,(u,v)=>valve(1,u).add(vec(0,-size*.016*v,0)),()=>tint(0xd3bda4),.66,true);
 }
}

function gravel(k){
 const rock=new IcosahedronGeometry(1,1),p=rock.attributes.position;
 const colors=[0x636d69,0x827c71,0x525d61,0x9a907c];
 for(let j=0;j<17;j++){
  k.findStarts.push(k.pos.length/3);
  const a=j*2.40,r=j===0?0:.21+.47*k.rnd(),size=j<3?.18+.055*k.rnd():.07+.07*k.rnd();
  const x=Math.cos(a)*r,z=Math.sin(a)*r,base=k.pos.length/3,seed=k.rnd()*tau;
  const v=i=>{
   const sx=p.getX(i),sy=p.getY(i),sz=p.getZ(i),warp=1+.16*Math.sin(3*sx-5*sz+seed);
   const xx=sx*warp+sy*.20,zz=sz*warp*.81;
   return vec(x+size*(xx*Math.cos(seed)-zz*Math.sin(seed)),size*(.28+.56*sy),z+size*(xx*Math.sin(seed)+zz*Math.cos(seed)));
  };
  for(let i=0;i<p.count;i+=3){
   const pts=[v(i),v(i+1),v(i+2)],n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
   const grain=.96+.07*k.rnd();
   for(const pt of pts){
    const radial=vec((pt.x-x)/size,(pt.y/size-.28)*2.6,(pt.z-z)/size).normalize();
    const rind=Math.max(0,Math.min(1,1.7*(Math.sin(2.2*radial.x+radial.z+seed)+.44*radial.y-.49)));
    const core=tint(colors[j%4],grain),chalk=tint(0xaba18d,grain);
    const col=core.map((c,i)=>c+(chalk[i]-c)*rind*.8);
    k._vert(pt,n.clone().lerp(radial,.57).normalize(),[0,0],col,LAYER.FLINT,[.53+.30*rind,0]);
   }
   k.idx.push(base+i,base+i+1,base+i+2);
  }
 }
}

function blade(k,base,yaw,reach,lift,width,sag,hex){
 const cx=Math.cos(yaw),cz=Math.sin(yaw);
 const shape=(u,v)=>{
  const wave=Math.sin(Math.PI*u),w=(2*v-1)*width*(.018+.982*wave**.8),s=reach*u;
  return vec(base.x+cx*s+cz*w,base.y+lift*u+sag*wave-.31*Math.abs(w),base.z+cz*s-cx*w);
 };
 const paint=(u,v)=>tint(hex,(v===.5?1.22:.88)+.14*u);
 patch(k,5,2,shape,paint,.70);
 patch(k,5,2,shape,paint,.77,true);
}

function reeds(k){
 for(let j=0;j<11;j++){
  k.findStarts.push(k.pos.length/3);
  const a=j*2.40,r=.37*Math.sqrt(k.rnd()),cx=Math.cos(a)*r,cz=Math.sin(a)*r,h=.44+.43*k.rnd();
  const axis=t=>vec(cx+Math.cos(a)*.12*t*t,-.012+h*t,cz+Math.sin(a)*.12*t*t);
  stem(k,axis,t=>.009-.005*t,()=>tint(0x77814e),{rings:4,sides:5,end:0xa49564});
  for(let i=0;i<4;i++)blade(k,axis(.04+i*.13),a+i*2.3,.22+.11*k.rnd(),h*(.53-i*.065),.014+.004*k.rnd(),.12, i===0?0x9b925b:0x70834b);
  for(const bend of [-.75,.13,.85]){
   const base=axis(.94),angle=a+bend;
   stem(k,t=>base.clone().add(vec(.084*t*Math.cos(angle),.12*t-.04*t*t,.084*t*Math.sin(angle))),t=>.005+.013*Math.sin(Math.PI*t),()=>tint(0xa08c56),{rings:4,sides:5,end:0xae986d});
  }
 }
}

function fruit(k,picked=false){
 const berry=Shapes.sphere(1,8,5);
 for(let j=0;j<7;j++){
  k.findStarts.push(k.pos.length/3);
  const a=j*2.40,rad=.18+.23*k.rnd(),h=.50+.31*k.rnd();
  const branch=t=>vec(Math.cos(a)*rad*(.35+.9*t),-.02+h*t,Math.sin(a)*rad*(.35+.9*t));
  stem(k,branch,t=>.025-.016*t,()=>tint(0x80633e),{rings:4,sides:6,end:0x927352});
  for(let i=0;i<6;i++){
   const start=branch(.32+.13*i),yaw=a+(i%2?1:-1)*1.06+.18*k.rnd();
   blade(k,start,yaw,.15+.075*k.rnd(),.035+i*.008,.038+.014*k.rnd(),.036,i%3?0x4a7040:0x607c45);
  }
  const tip=branch(.80),dx=Math.cos(a),dz=Math.sin(a);
  for(let b=0;b<6;b++){
   const q=tau*b/5,spread=b===5?0:.043;
   const x=tip.x+dx*.068+Math.cos(q)*spread,y=tip.y+(b===5?-.052:.018*Math.sin(q)),z=tip.z+dz*.068+Math.sin(q)*spread;
   const size=.031+.009*k.rnd();
   // Keep three small green fruits and the identical branches after harvesting.
   if(picked&&(j%3!==0||b!==2))continue;
   const color=picked?0x79824f:b===3?0x8c5141:b%2?0x7e3441:0x9a4750;
   k.geometry(berry,place(x,y,z,0,0,0,picked?size*.68:size),{color:tint(color),params:[.37,0]});
  }
 }
}

const scatter={drift,shells,gravel,reeds,fruit,'fruit-picked':k=>fruit(k,true)};
export function addShoreFind(k,prop){
 if(!Object.hasOwn(scatter,prop))return false;
 k.findStarts=[];
 const add=scatter[prop];
 add(k);return true;
}

// Keep the roots vertical and let each footprint follow the local ground tangent.
export function seatShoreFind(mesh,prop,terrain){
 if(!Object.hasOwn(scatter,prop))return;
 const n=terrain.normalAt(mesh.position.x,mesh.position.z,new Vector3());
 mesh.matrix.makeShear(-n.x/n.y,0,0,0,0,-n.z/n.y).setPosition(mesh.position);
 mesh.matrixAutoUpdate=false;mesh.matrixWorldNeedsUpdate=true;
 const source=mesh.geometry,starts=source.userData.findStarts;
 const pos=source.attributes.position,adjustments=[];
 const sx=-n.x/n.y,sz=-n.z/n.y,{x,y,z}=mesh.position;
 for(let part=0;part<starts.length;part++){
  const end=starts[part+1]??pos.count;
  let gap=Infinity,bottom=Infinity;
  for(let i=starts[part];i<end;i++){
   const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
   gap=Math.min(gap,y+px*sx+pz*sz+py-terrain.heightAt(x+px,z+pz));
   bottom=Math.min(bottom,py);
  }
  // Preserve intentional burial of gravel and roots. Shells and wood rest on the sand.
  adjustments.push(Math.min(0,bottom)-gap);
 }
 if(adjustments.every(d=>Math.abs(d)<.002))return;
 // Vertex/material/index buffers stay shared. Only per-site positions differ.
 const geo=new BufferGeometry(),placed=new Float32BufferAttribute(pos.array,3);
 for(const [name,attr] of Object.entries(source.attributes))geo.setAttribute(name,attr);
 geo.setIndex(source.index);geo.setAttribute('position',placed);geo.userData.findStarts=starts;
 for(let part=0;part<starts.length;part++){
  const end=starts[part+1]??pos.count;
  for(let i=starts[part];i<end;i++)placed.setY(i,pos.getY(i)+adjustments[part]);
 }
 geo.computeBoundingBox();geo.computeBoundingSphere();mesh.geometry=geo;
}

// Emergency sleeping mat. The rushes are plaited across the body and the rolled head,
// with a cord selvedge, two ties and the coiled edge visible at each end of the roll.
export function addRushBed(k){
 const fibre=tint(0xb99b64),cord=tint(0x836946),hem=tint(0x92734d);
 const sheet=(u,v)=>{
  const round=.018*Math.max(0,1-Math.min(v,1-v)*17);
  return vec((u-.5)*(.90-round),.025+.006*Math.sin(v*14+u)*Math.cos(u*5)+.013*(2*u-1)**4,.88-1.64*v);
 };
 const body=(u,v)=>tint(v>=.82&&v<=.88?0x95805d:0xc5aa73,.96+.04*Math.cos(tau*u*2));
 patch(k,9,14,sheet,body,.83,false,LAYER.RUSH_MAT,[.90,1.64]);
 patch(k,4,8,(u,v)=>sheet(u,v).add(vec(0,-.014,0)),()=>hem,.88,true);
 for(const u of [0,1]){
  const edge=[];for(let j=0;j<=16;j++)edge.push(sheet(u,j/16));
  k.rope(edge,.011,hem,6);
 }
 const foot=[];for(let i=0;i<=10;i++)foot.push(sheet(i/10,0));k.rope(foot,.011,hem,6);
 for(let i=0;i<22;i++){
  const base=sheet((i+.55)/22,0),drop=.04+.025*(.5+.5*Math.sin(i*8));
  k.rope([base,base.clone().add(vec(.003,.001,.022)),base.clone().add(vec(.008*Math.sin(i*5),-.013,drop))],.0036,fibre,4);
 }
 const rollCenter=vec(0,.112,-.73),rad=.092;
 stem(k,t=>rollCenter.clone().add(vec((t-.5)*.88,0,0)),t=>rad*(.96+.04*Math.cos(t*tau)),
  ()=>tint(0xbea16d),{rings:8,sides:24,rough:.83,end:0xb79b6a,layer:LAYER.RUSH_MAT,uvScale:[.88,rad*tau]});
 for(const s of [-1,1]){
  const spiral=[];
  for(let i=0;i<=46;i++){
   const t=i/46,angle=t*tau*2.25,r=.008+.075*t;
   spiral.push(vec(s*.442,rollCenter.y+r*Math.cos(angle),rollCenter.z+r*Math.sin(angle)));
  }
  k.rope(spiral,.0036,hem,5);
  const x=s*.295,tie=[];
  for(let i=0;i<=24;i++){
   const a=tau*i/24;tie.push(vec(x+.006*Math.sin(a),rollCenter.y+.096*Math.cos(a),rollCenter.z+.096*Math.sin(a)));
  }
  k.rope(tie,.009,cord,6);
  k.rope([vec(x,.106,-.633),vec(x+s*.025,.055,-.60),vec(x+s*.056,.038,-.55)],.007,cord,5);
 }
}
