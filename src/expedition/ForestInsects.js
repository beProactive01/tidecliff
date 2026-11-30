import {sculpt} from './AnimalSculpt.js';
import {mulberry32} from '../util/Noise.js';

export function forestInsect(id){
 const {body,ring,taper,patch,joint,finish}=sculpt(id===50?'fur':id===47?'elytra':'chitin');
 const rng=mulberry32(id*73),beetle=id===47,bee=id===48,spider=id===50,millipede=id===51,cricket=id===52;
 const ink=0x292323,chestnut=0x674832,sand=0xa7885d;
 if(millipede){
  const center=i=>[.043*Math.sin(i*.097),.043,.255-i*.020];
  for(let i=0;i<26;i++){
   const [x,y,z]=center(i),r=.027+.014*Math.sin(Math.PI*(i+.7)/27)**.45;
   ring([[x,y,z+.013],[x,y+.001,z],[x,y,z-.013]],u=>[r*(.88+.12*Math.sin(Math.PI*u)),r*.80],
    u=>u>.74?0x986e48:0x453b30,7,18);
   for(const side of [-1,1])for(const offset of [-.004,.004])
    taper([[x+side*r*.76,y-.009,z+offset],[x+side*r*1.33,.026,z+.012+offset],[x+side*r*1.60,.004,z+.005+offset]],.0035,.0014,sand);
  }
 }else{
  const abdomen=beetle?0x256e5a:bee?0x282d30:spider?0x564334:0x655238;
  body([[0,.095,-.220],[0,.11,-.137],[0,.128,-.035],[0,.127,.03]],spider?.10:.073,spider?.084:.056,abdomen,30,30);
  body([[0,.117,-.045],[0,.14,.033],[0,.134,.095]],spider?.084:.072,bee?.070:.053,bee?0x5c503d:beetle?0x488468:chestnut);
  if(!spider)body([[0,.126,.071],[0,.137,.107],[0,.119,.15]],.057,.047,beetle?0x29604e:ink);
  for(const side of [-1,1]){
   if(!spider){
    body([[side*.043,.141,.097],[side*.052,.142,.113],[side*.043,.135,.129]],.015,.022,0x262825);
    taper([[side*.028,.146,.12],[side*.044,.169,.158],[side*(cricket?.083:.075),.194,cricket?.428:.219]],.004,.0012,ink);
   }else{
    body([[side*.029,.146,.073],[side*.038,.132,.106],[side*.035,.112,.114]],.021,.025,chestnut);
    for(let i=0;i<3;i++)body([[side*(.012+i*.012),.163,.071],[side*(.012+i*.012),.164,.084]],.005,.006,0x191717,8,10);
   }
   const count=spider?4:3;
   for(let j=0;j<count;j++){
    const f=j/(count-1),z=.066-f*.104,sgn=1-2*f,scale=spider?1.42:1;
    const root=[side*.052,.126,z],knee=[side*(.113+.017*f)*scale,.164+f*.020,z+sgn*.060],ankle=[side*(.193+.029*f)*scale,.036,z+sgn*.087];
    const tip=[side*(.215+.026*f)*scale,.010,z+sgn*.136],hind=cricket&&j===count-1;
    body([root,knee],hind?.025:spider?.015:.009,hind?.033:spider?.014:.008,spider?0x665043:chestnut,14,12);
    ring([knee,ankle],u=>{const r=(spider?.013:.007)*(1-.5*u);return [r,r];},u=>spider&&u>.12&&u<.26?sand:chestnut,14,12);
    taper([ankle,tip],spider?.007:.004,.0018,ink);
   }
   if(beetle||cricket){
    patch(30,15,(u,v)=>{const b=Math.sin(Math.PI*u)**.64;
     return [side*(.002+.084*b*v),.144+.039*b*(1-v*v),.053-.265*u];},
     (u,v)=>beetle?(v>.84?0x327d71:v<.06?0x294736:Math.sin(v*72)>.7?0x588f67:0x326f54):Math.sin(v*42+u*5)>.32?0x9a8059:0x635338);
   }
   if(bee||beetle){
    joint('wing'+(side>0?'Right':'Left'),[side*.043,.154,.044]);
    for(const fore of [false,true])patch(19,14,(u,v)=>{const b=Math.sin(u*Math.PI)**.73;
     return [side*(.043+u*(fore?.302:.207)),.154+.026*u+.012*b*Math.sin(Math.PI*v),.044-.1*u-(fore?0:.049)+(v-.5)*b*(fore?.114:.082)];},
     (u,v)=>Math.abs(Math.sin(v*22+u*6))<.13?0x665d4a:0xb5afa0);
    joint();
   }
  }
  if(bee||spider){
   for(let i=0;i<(spider?170:220);i++){
    const u=rng(),a=rng()*Math.PI*2,r=Math.sin(Math.PI*u)**.64,z=bee?-.036+.113*u:-.212+.206*u;
    const x=r*Math.cos(a)*(bee?.066:.095),y=(bee?.138:.115)+r*Math.sin(a)*(bee?.060:.080);
    if(y<.098)continue;
    taper([[x,y,z],[x*1.08,y+.006,z-.002],[x*1.13,y+.011,z-.008]],.002,.0003,i%3?sand:chestnut);
   }
  }
 }
 if(millipede)for(const side of [-1,1])taper([[side*.017,.046,.261],[side*.051,.058,.282],[side*.066,.05,.309]],.004,.0018,sand);
 return finish();
}
