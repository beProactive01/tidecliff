import { sculpt } from './AnimalSculpt.js';
import { Matrix4 } from '../engine/index.js';

const limbName=(front,side)=>'leg'+(front?'Front':'Rear')+(side>0?'Right':'Left');
const wingName=side=>'wing'+(side>0?'Right':'Left');

function frog(id){
	const {body,ring,taper,joint,finish}=sculpt('amphibian');
	const colors={36:[0x6f8244,0xc1bc78],37:[0x956b4c,0xc4a986],38:[0x74644b,0xae9b75]};
	const [upper,lower]=colors[id], toad=id===38;
	const skin=(u,v)=>Math.sin(v)<-.38?lower:Math.sin(5*v+u*17)*Math.sin(11*v-u*19)>.44?0x60553b:upper;
	// A single broad-backed skin continues into the flat snout, narrowing at
 // the waist and widening again across the tympana.
 ring([[0,.075,-.131],[0,.087,-.076],[0,.095,-.010],[0,.096,.065],[0,.087,.112],[0,.077,.149]],
   u=>{const bell=Math.sin(Math.PI*u)**.63;return [(.070+(toad?.021:0)+.032*u**5)*bell,.055*bell*(1-.59*u**2)];},
   skin,44,38);
 for(const side of [-1,1]){
  body([[side*.045,.108,.07],[side*.052,.119,.096],[side*.046,.110,.113]],.018,.018,upper);
  body([[side*.054,.119,.084],[side*.060,.122,.099],[side*.054,.118,.110]],.013,.014,0x9f8859);
  body([[side*.062,.120,.086],[side*.069,.120,.100],[side*.061,.120,.108]],.004,.004,0x27261f);
  taper([[side*.056,.088,.067],[side*.055,.085,.104],[side*.028,.079,.135],[0,.077,.147]],.0019,.0007,0x725f48);
  taper([[side*.023,.132,.088],[side*.048,.138,.062],[side*.063,.125,.014],[side*.044,.109,-.078]],.007,.002,lower);
		for(const front of [true,false]){
			const z=front?.061:-.074,hip=[side*.049,.076,z];joint(limbName(front,side),hip);
			const knee=[side*(front?.089:.117),front?.050:.067,z+(front?-.026:.053)];
			const heel=[side*(front?.095:.114),.019,z+(front?.029:-.052)];
			body([hip,knee],front?.015:.028,front?.012:.025,upper);
			taper([knee,heel],front?.012:.017,.007,upper);
			for(let j=0;j<(front?4:5);j++){
				const k=j-(front?1.5:2), tip=[heel[0]+side*(.022+k*.012),.008,heel[2]+.045-.009*Math.abs(k)];
				taper([heel,[tip[0],.013,tip[2]-.012],tip],.004,.002,lower);
				if(!toad)body([[tip[0],.009,tip[2]-.004],[tip[0],.009,tip[2]+.004]],.004,.0025,lower,6,8);
			}
		}
		joint();
	}
	return finish();
}

function forestBoa() {
	const {ring,body,taper,eye,finish}=sculpt('scales'), path=[];
	for(let i=0;i<=24;i++){
		const u=i/24;path.push([.125*Math.sin(9*u)*Math.sin(Math.PI*u),.038+.054*u**5,(u-.5)*1.26]);
	}
	ring(path,u=>{const r=.007+.045*Math.sin(Math.PI*u*.85)**.64;return [r,r*.83];},
		(u,v)=>Math.sin(v)<-.56?0xbca781:Math.cos(46*u+2.8*Math.cos(2*v))>.06?0x614b37:0xa48663,72,24);
	body([[0,.084,.595],[0,.090,.637],[0,.084,.685],[0,.079,.714]],.044,.029,0x896f50);
	for(const side of [-1,1])eye(side*.032,.099,.661,.006,side);
	taper([[0,.077,.702],[0,.075,.731]],.0023,.0014,0x39252e);
	return finish();
}

function bat(id) {
	const {body,ring,joint,patch,taper,finish}=sculpt('wing');
	const span=id===40?.39:id===41?.245:.355, hide=id===41?0x604646:0x4e3a35;
	ring([[0,.262,-.128],[0,.272,-.086],[0,.287,-.030],[0,.301,.023],[0,.311,.065],[0,.326,.093],[0,.309,.134],[0,.302,.151]],
   u=>{const core=Math.sin(Math.PI*u)**.55,neck=1-.34*Math.exp(-((u-.58)**2)/.009);
    return [.047*core*neck*(1-.35*u**5),.053*core*neck*(1-.48*u**4)];},
   (u,v)=>u>.86?0x49342a:Math.sin(v)>.56?0x594436:0x473930,52,30);
 for(const side of [-1,1]){
  body([[side*.026,.331,.094],[side*.031,.334,.104],[side*.027,.33,.111]],.007,.008,0x191714,12,14);
  taper([[side*.022,.317,.121],[side*.012,.305,.146]],.009,.004,0x594139);
  taper([[side*.023,.271,-.061],[side*.044,.234,-.095],[side*.048,.227,-.124]],.008,.003,hide);
  for(let j=0;j<3;j++)taper([[side*(.045+j*.003),.227,-.122],[side*(.048+j*.003),.224,-.133],[side*(.047+j*.003),.230,-.135]],.0018,.0005,0x4c3828);
  const ear=id===41?.085:.049;
		patch(12,8,(u,v)=>[side*(.022+.031*u+.019*Math.sin(Math.PI*u)*(2*v-1)),.342+u*ear,
			.082-.022*u+.012*Math.sin(v*Math.PI)*Math.sin(u*Math.PI)],(u,v)=>v>.25&&v<.78?0x956d68:hide);
		const base=[side*.036,.291,.035];joint(wingName(side),base);
		const wrist=[side*span*.47,.325,.115], root=[side*.022,.252,-.084];
		const tips=[[span,.290,.015],[span*.85,.258,-.068],[span*.59,.242,-.125],[span*.32,.242,-.129],[Math.abs(root[0]),root[1],root[2]]];
		const edge=tips.map(([x,y,z])=>[side*x,y,z]);
		taper([base,[side*span*.27,.275,.066],wrist],.010,.006,0x786052);
		// Propatagium joins the shoulder to wrist. The plagiopatagium spans
  // elbow to ankle, closing the gap between the digit fan and flank.
  patch(14,12,(u,v)=>{const shoulder=base.map((n,j)=>n+(root[j]-n)*u);
   return shoulder.map((n,j)=>n+(wrist[j]-n)*v+(j===1?.016*Math.sin(Math.PI*v):0));},hide);
  taper([wrist,[wrist[0]+side*.009,.345,.119],[wrist[0]+side*.008,.351,.112]],.004,.001,0x795d47);
  for(let k=0;k<edge.length-1;k++){
			const A=edge[k],B=edge[k+1];
			patch(10,10,(u,v)=>{
				const sag=.025*Math.sin(Math.PI*u), q=A.map((n,j)=>n+(B[j]-n)*u);
				q[2]+=sag;return q.map((n,j)=>wrist[j]+(n-wrist[j])*v+(j===1?-.013*Math.sin(v*Math.PI)*Math.sin(u*Math.PI):0));
			},(u,v)=>v>.92||u<.08?0x74564e:hide);
			taper([wrist,A],.005,.0012,0x876d59);
		}
		joint();
	}
	return finish();
}

// Longwing butterfly: four individual scalloped wings, with the bands continuing
// across the veins in wing coordinates. The left and right pairs pivot at the thorax.
function longwing(){
	const {body,taper,patch,joint,finish}=sculpt('wing');
	body([[0,.124,-.16],[0,.131,-.03],[0,.147,.091]],.023,.024,0x2c2724);
	for(const side of [-1,1]){
		taper([[side*.013,.149,.079],[side*.033,.188,.162],[side*.071,.202,.202]],.004,.002,0x282525);
		joint(wingName(side),[side*.014,.144,.020]);
		for(const fore of [false,true]){
			patch(29,22,(u,v)=>{
				const bell=Math.sin(Math.PI*u)**.66;
				const length=fore?.405:.274;
				return [side*(.014+length*u),.144+.083*u+.020*bell*Math.sin(Math.PI*v),
					(fore?.066:-.033)+(fore?.115:-.082)*u+(v-.5)*bell*(fore?.199:.221)-.010*bell*Math.cos(u*31)*v];
			},(u,v)=>{
				const vein=Math.abs(Math.sin((v+.22*u)*Math.PI*7))<.11;
				if(vein)return 0x302725;
				if(fore&&u>.41+v*.13&&u<.62+.08*v)return 0xcb4a2d;
				if(u>.76&&u<.89&&Math.sin(v*19)>.0)return 0xeec78c;
				if(!fore&&v>.55&&v<.65)return 0xd5974b;
				return 0x2a2927;
			});
		}
		joint();
	}
	return finish();
}

export function forestAnimal(id){
	if(id===36||id===37)return frog(id);
	if(id===39)return forestBoa();
	if(id===41||id===42)return bat(id);
	if(id===49)return longwing();
	return null;
}

// The swept ivory tusks follow the animated mandible when the boar roots.
export function dressBoar(rig){
 const sculptor=sculpt('fur');sculptor.joint('jaw');
 for(const s of [-1,1])sculptor.ring([[s*.087,.415,.944],[s*.112,.408,.990],
  [s*.145,.429,1.003],[s*.157,.473,.992],[s*.154,.484,.980]],
  u=>[.021*(1-u)+.001,.016*(1-u)+.001],u=>u>.44?0xdbc8a7:0xa38c66,18,12);
 const parts=sculptor.finish().children.slice();
	const attachments=parts.map(part=>{
		const idx=rig.gltf.nodes.findIndex(n=>n.name===part.name), inverse=new Matrix4().fromArray(rig.world,idx*16).invert();
		part.matrixAutoUpdate=false;rig.group.add(part);
		return {idx,inverse,part};
	});
	return ()=>{for(const {idx,inverse,part} of attachments){
		part.matrix.fromArray(rig.world,idx*16).multiply(inverse);part.matrixWorldNeedsUpdate=true;
	}};
}
