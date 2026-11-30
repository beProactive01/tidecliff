import { sculpt } from './AnimalSculpt.js';

const birds={
	53:{span:.94,back:0x61584e,breast:0x9a9280,head:0xe6d5a9,flight:0x443f3b,bill:0xb59b76},
	54:{span:.82,back:0x78858a,breast:0xadada0,head:0xc3c5b7,flight:0x4d595e,bill:0xd4a54c},
	55:{span:.43,back:0x303737,breast:0xe5e1cf,head:0xede9dc,flight:0x262a29,bill:0x322f29},
	56:{span:.20,back:0x53594a,breast:0xd2ad3f,head:0x494a43,flight:0x46483c,bill:0x38352c},
	57:{span:.76,back:0x72563d,breast:0xbfaa89,head:0x88684e,flight:0x4b3d33,bill:0x544f45},
	58:{span:.39,back:0x8a7358,breast:0xc2a887,head:0xa48a67,flight:0x615142,bill:0xa58e6b},
};
function bird(id) {
	const {joint,body,ring,taper,eye,finish}=sculpt('feather'), c=birds[id];
	const pelican=id===53, wader=id===54||id===55, small=id===56, owl=id===58;
	const size=small?.55:1, base=wader?.34:.24;
	body([[0,base,-.29*size],[0,base+.02,.01],[0,base+.055,.19*size]],.115*size,.135*size,
		(u,v)=>Math.sin(v)<-.20?c.breast:c.back);
	const headY=base+(wader?.32:pelican?.20:.14)*size, hz=(wader?.22:.15)*size;
	body([[0,base,.07*size],[0,base+.13*size,wader?.015:.12*size],[0,headY,hz]],(pelican?.09:.06)*size,.055*size,c.head);
	body([[0,headY,hz-.09*size],[0,headY+.015*size,hz],[0,headY,hz+.09*size]],.080*size,.084*size,c.head);
	const start=hz+.047*size, tip=start+(pelican?.46:wader?.25:small?.12:.085)*size;
	ring([[0,headY,start],[0,headY-.012*size,(start+tip)/2],[0,headY-(wader?.02:.045)*size,tip]],
		u=>[(pelican?.052:.028)*size*(1-u)+.001,(wader?.018:.022)*size*(1-u)+.001],c.bill);
	if(pelican) body([[0,headY-.034,start],[0,headY-.087,(start+tip)/2],[0,headY-.044,tip-.012]],.051,.047,0xb49a72);
	for(const s of [-1,1]){
		eye(s*.063*size,headY+.018*size,hz+.029*size,(owl?.024:.014)*size,s);
		if(id===56)taper([[s*.061*size,headY+.029*size,hz-.042*size],[s*.074*size,headY+.042*size,hz+.03*size]],.009,.004,0xeae4c9);
		if(id===54)taper([[s*.04,headY+.037,hz-.035],[s*.038,headY+.064,hz-.144],[s*.012,headY+.02,hz-.24]],.013,.0015,0x393d40);
		const hip=[s*.053*size,base-.035*size,-.025*size];
		joint('legFront'+(s>0?'Right':'Left'),hip);
		const foot=[s*.055*size,.011,wader?.02:-.05*size],ankle=[s*.062*size,base*.48,-.083*size];
		taper([hip,ankle,foot],.011*size,.006*size,id===55?0xc48d81:0x71654e);
		for(let k=-1;k<=1;k++)taper([foot,[foot[0]+k*.042*size,.005,foot[2]+.07*size]],.006*size,.0015,0x797056);
		const shoulder=[s*.065*size,base+.065*size,.060*size];joint('wing'+(s>0?'Right':'Left'),shoulder);
		const span=c.span;
		body([shoulder,[s*span*.30,base+.077*size,.10*size],[s*span*.68,base+.075*size,.056*size]],.071*size,.075*size,c.back);
		for(let layer=0;layer<2;layer++)for(let j=0;j<13;j++){
			const f=j/12, x=(.10+.70*f)*span;
			const reach=(.16+.23*f)*(layer?.65:1), rootZ=.105*size-.037*f;
			const end=[s*(x+(.10+.12*f)*span*(layer?.62:1)),base+(.014+.035*f+layer*.035)*size,rootZ-reach*size];
			const begin=[s*x,base+(.070+layer*.017)*size,rootZ];
			body([begin,[(begin[0]+end[0])/2,begin[1]+.012,(begin[2]+end[2])/2],end],(.024+.015*(1-f))*size,.006*size,
				(u,v)=>layer?c.back:(id===57||owl)&&u>.58&&Math.floor(u*12)%3===0?c.back:c.flight,13,10);
		}
		joint();
	}
	for(let i=-4;i<=4;i++){
		const f=i/4;
		body([[.045*f*size,base,-.18*size],[.087*f*size,base+.012,(-.34+.043*Math.abs(f))*size]],
			.020*size,.006*size,id===57?0x965939:c.flight,12,10);
	}
	return finish();
}
function octopus() {
	const {body,joint,eye,ring,finish}=sculpt('mantle');
	const pigment=(u,v)=>Math.sin(v)<-.4?0xb18d70:Math.sin(v*4+u*14)*Math.cos(v*7-u*10)>.44?0x8d6953:0x9e785f;
	body([[0,.16,-.31],[0,.24,-.13],[0,.20,.06]],.157,.142,pigment,28,36);
	body([[0,.182,-.018],[0,.18,.098],[0,.139,.19]],.134,.096,pigment);
	for(const s of [-1,1])eye(s*.11,.219,.098,.030,s);
	for(let k=0;k<8;k++){
		const a=Math.PI*2*k/8+.12, dir=[Math.cos(a),Math.sin(a)], length=.49+.11*Math.sin(2.6*k);
		const at=u=>{const bend=.10*u*u*Math.sin(k+5*u);return [dir[0]*(.067+u*length)-dir[1]*bend,
			.15*Math.pow(1-u,2)+.018+.052*u**3*(1+Math.sin(k+7*u)),.077+dir[1]*(.067+u*length)+dir[0]*bend];};
		joint('arm'+k,at(0));
		ring(Array.from({length:10},(_,i)=>at(i/9)),u=>{const r=.052*(1-u)**1.25+.0018;return [r,r*.83];},pigment,30,16);
		for(let i=1;i<=14;i++)for(const s of [-1,1]){
			const u=i/16,p=at(u),size=.0125*(1-u)+.0035;
			const x=p[0]+s*dir[1]*size*1.4,y=p[1]-.025*(1-u),z=p[2]-s*dir[0]*size*1.4;
			body([[x,y+size*.28,z-size],[x,y,z+size]],size,size*.45,(t)=>t>.32&&t<.66?0x916c58:0xd4b396,5,8);
		}
	}
	// Small papillae break up the mantle outline as the animal settles into rock.
	joint();
	for(let j=0;j<27;j++){
		const a=j*2.39996, z=-.25+(j%9)*.03, w=.131*Math.sqrt(Math.max(.1,1-((z+.126)/.20)**2));
		const x=Math.cos(a)*w, y=.224+Math.abs(Math.sin(a))*w*.83;
		body([[x,y-.010,z-.009],[x,y+.005,z+.011]],.011,.009,j%3?0x896c55:0xaa8270,6,8);
	}
	return finish();
}
function lizard(id){
	const {body,ring,taper,joint,eye,finish}=sculpt('scales');
	const dark=id===32?0x59634c:id===33?0x577e46:id===34?0x659845:0xa58b70;
	const pale=id===35?0xc6b198:0xa3a77e, stout=id===32?1.28:1;
	const skin=(u,v)=>Math.sin(v)<-.35?pale:Math.cos(u*44+1.4*Math.sin(v))>.79?0x696c4c:dark;
	body([[0,.104,-.21],[0,.143,-.035],[0,.161,.155]],.086*stout,.078*stout,skin,28,28);
	ring([[0,.15,.08],[0,.19,.18],[0,.173,.26],[0,.159,.30]],u=>[.071*(1-u*.72)*Math.min(1,(1-u)*12)+.001,.054*(1-u*.62)*Math.min(1,(1-u)*11)+.001],skin);
	taper([[0,.11,-.17],[.029,.089,-.32],[.10,.052,-.48],[.16,.029,-.61],[.177,.021,-.72]],.052*stout,.002,dark);
	for(const s of [-1,1]){
		eye(s*.046,.205,.197,.013,s);
		for(const front of [true,false]){
			const h=[s*.060,.116,front?.10:-.12];joint('leg'+(front?'Front':'Rear')+(s>0?'Right':'Left'),h);
			const knee=[s*(front?.128:.185),.080,h[2]-(front?.038:-.062)],foot=[s*(front?.17:.216),.021,h[2]-.058];
			taper([h,knee],front?.021:.033,.017,dark);taper([knee,foot],.017,.009,pale);
			for(let j=-2;j<=2;j++)taper([foot,[foot[0]+s*(.025+j*.006),.014,foot[2]+.018],[foot[0]+s*(.044+j*.010),.010,foot[2]+.042-j*.017]],.0045,.0017,dark);
			joint();
		}
	}
	if(id===32||id===33){
		// Subtympanic cheek shields, folded dewlap and pale labial scales.
		for(const side of [-1,1]){
			body([[side*.061,.175,.121],[side*.067,.177,.155],[side*.059,.174,.18]],.012,.022,0xb0b294,13,16);
			for(let j=0;j<5;j++)body([[side*(.045-.004*j),.153,.19+j*.016],[side*(.046-.004*j),.153,.202+j*.016]],.006,.006,0xb9b49b,6,8);
		}
		ring([[0,.143,.079],[0,.103,.132],[0,.127,.204]],u=>[.007,.051*Math.sin(Math.PI*u)+.004],0xa9895f,17,12);
	}
	if(id===32)for(let j=0;j<17;j++){const z=.13-j*.022,h=.021+.027*Math.sin((j+1)/18*Math.PI);
		taper([[0,.217-.070*j/17,z],[0,.217+h-.070*j/17,z-.015]],.014,.0015,0xa8a178,.42);}
	return finish();
}
function crustacean(lobster) {
	const {body,ring,taper,eye,joint,finish}=sculpt('shell');
	const rust=lobster?0x9e5738:0x854c42, buff=lobster?0xceac7b:0xb18068;
	const stripe=(u,v)=>Math.sin(28*u+2*Math.sin(v*3))>.67?buff:rust;
	// Shield over the gill chambers; the abdomen of the terrestrial crab curls underneath it.
	ring([[0,.097,-.14],[0,.127,-.015],[0,.118,.14]],u=>{
		const t=Math.sin(Math.PI*u)**.56;
		return [(lobster?.095:.172)*t+.01,(lobster?.081:.083)*t+.007];
	},(u,v)=>Math.cos(9*v+u*8)>.68?buff:rust,34,40);
	for(const side of [-1,1]){
		for(let k=0;k<6;k++){
			const z=-.075+k*.034, x=side*(lobster?.083:.146)*Math.sin((k+2)/9*Math.PI);
			taper([[x,.15,z],[x*1.13,.166,z-.008],[x*1.20,.173,z-.024]],.012,.001,buff);
		}
		taper([[side*.045,.133,.081],[side*.068,.177,.144]],.014,.010,rust);
		eye(side*.070,.177,.146,.017,side);
		if(lobster){
			taper([[side*.050,.154,.114],[side*.084,.185,.18],[side*.095,.210,.245]],.013,.002,buff);
			taper([[side*.058,.133,.114],[side*.100,.152,.222],[side*.140,.206,.30],
				[side*.187,.214,.45],[side*.235,.161,.64]],.013,.0009,stripe);
		}else{
			const x=side*.245;
			taper([[side*.091,.10,.043],[side*.155,.087,.116],[x,.135,.153]],.027,.021,rust);
			body([[x,.131,.113],[x,.145,.166],[x-side*.008,.15,.207]],side>0?.044:.033,.032,rust);
			for(const lip of [-1,1])taper([[x,.15+lip*.017,.186],[x-side*.004,.15+lip*.021,.219],
				[x-side*.014,.15+lip*.003,.240]],.012,.002,buff);
		}
	}
	if(lobster){
		for(let i=0;i<6;i++){
			const z=-.104-i*.035, width=.082-i*.0048;
			body([[0,.103-i*.005,z-.036],[0,.103-i*.005,z+.018]],width,.049-i*.0025,
				u=>u<.21?0xdfbf86:rust,12,25);
		}
		for(let k=-2;k<=2;k++){
			const x=k*.034;
			body([[x*.24,.065,-.28],[x*.77,.048,-.327],[x*1.32,.037,-.383+.015*Math.abs(k)]],
				.030,.007,stripe,14,12);
		}
	}
	for(const side of [-1,1])for(let i=0;i<(lobster?5:4);i++){
		const z=.072-i*.043, sweep=.063-i*.034, x=side*(lobster?.074:.13);
		const knee=side*(lobster?.157:.200), reach=side*(lobster?.219:.263);
		const origin=[x,.10,z];joint('walking'+(side<0?'L':'R')+i,origin);
		taper([origin,[knee*.89,.094,z+sweep*.42],[knee,.134,z+sweep*.70]],.014,.010,stripe);
		taper([[knee,.134,z+sweep*.70],[reach,.062,z+sweep]],
			.012,.007,stripe);
		taper([[reach,.062,z+sweep],[reach*1.04,.021,z+sweep+.016],[reach*.98,.009,z+sweep+.03]],.008,.0015,buff);
	}
	return finish();
}
export function coastalAnimal(id){
	if(id===26||id===46)return crustacean(id===26);
	if(birds[id])return bird(id);
	if(id===29)return octopus();
	if(id>=32&&id<=35)return lizard(id);
	return null;
}
