import {sculpt} from './AnimalSculpt.js';

export function openWaterAnimal(id){
 const jelly=id===23,{ring,taper,body,patch,eye,finish}=sculpt(jelly?'jelly':'mantle');
 if(jelly){
  // The transparent saucer reveals the four horseshoe-shaped gonads below
  // the central dome. Scalloped lappets and the oral arms have separate relief.
  patch(80,20,(u,v)=>{
   const a=u*Math.PI*2,r=(.222+.006*Math.cos(16*a)*v**3)*v;
   return [r*Math.cos(a),.249+.105*(1-v*v)**.64+.006*Math.cos(a*16)*v**4,r*Math.sin(a)];
  },(u,v)=>Math.abs(Math.sin(16*Math.PI*u))<.12&&v>.32?0xbdc8ce:0xabc7d0);
  for(let k=0;k<4;k++){
   const a=k*Math.PI/2,path=[];
   for(let j=0;j<=17;j++){const t=(j/17*1.60-.80)*Math.PI;
    path.push([.059*Math.cos(a)+.033*Math.cos(t+a),.309+.003*Math.cos(t),.059*Math.sin(a)+.033*Math.sin(t+a)]);}
   ring(path,()=>[.006,.006],0xcd97a8,27,9);
   patch(23,6,(u,v)=>[.035*Math.cos(a)+.045*u*Math.sin(7*u+a)+(v-.5)*.037*Math.cos(a),
    .292-.16*u+.011*Math.sin(v*8+u*17),.035*Math.sin(a)+.031*u*Math.cos(8*u+a)+(v-.5)*.037*Math.sin(a)],0xbdadbd);
  }
  for(let k=0;k<56;k++){const a=k*2.39996,r=.219,x=r*Math.cos(a),z=r*Math.sin(a);
   taper([[x,.253,z],[x*1.014,.225,z*1.02],[x+.012*Math.sin(a),.187+.024*Math.cos(a*11),z+.008*Math.cos(a)]],.002,.0005,0xbbc9cb);}
 }else{
  ring([[0,.20,-.35],[0,.22,-.22],[0,.23,-.04],[0,.226,.10]],u=>{
   const r=.007+.092*Math.sin(Math.PI*u*.76)**.86;return [r,r*.88];},
   (u,v)=>Math.sin(v)<-.4?0xd3bfa9:Math.sin(v*7+u*53)>.74?0xb17e6d:0xb99581,44,32);
  body([[0,.222,.077],[0,.224,.130],[0,.208,.185]],.075,.062,0xbf9a83);
  for(const side of [-1,1]){
   eye(side*.055,.233,.141,.022,side);
   patch(24,13,(u,v)=>{const fan=Math.sin(Math.PI*u)**.78;return [side*(.019+.067*u+.116*v*fan),.219+.014*Math.sin(v*Math.PI)*fan,-.339+u*.295+.021*v*fan];},0xc39d87);
  }
  for(let j=0;j<10;j++){
   const a=j*Math.PI/5,reach=j<2?.267:.138,x=.040*Math.cos(a),y=.208+.036*Math.sin(a);
   const path=[[x,y,.151],[x*1.17,y+.009,.205],[x*1.65,y-.034,.211+reach*.47],[x*1.85,y-.020,.19+reach]];
   taper(path,j<2?.005:.009,.0015,0xbe937e);
   if(j<2)body([path[2],path[3]],.012,.009,0xb18571,16,12);
  }
 }
 return finish();
}
