// Original reef forms in metres. Profile coordinates also drive the living tissue materials.
// All three LODs use the same growth axes so silhouettes survive a change of mesh.
import { Vector3 } from '../../engine/index.js';
import { MeshBuilder, sheet, tube } from './ReefGeometry.js';

const tau = Math.PI * 2;

export function flutedClam(rng, lod) {
	const mesh = new MeshBuilder(), phase = rng() * tau;
	const length = [64, 44, 28][lod], rings = [12, 8, 5][lod];
	for (const side of [-1, 1]) {
		const rim = u => {
			const bell = Math.pow(Math.max(.002, Math.sin(Math.PI*u)), .64);
			const flute = (.5+.5*Math.cos(u*tau*5+phase)) * bell;
			return {bell, half: .13+.27*bell+.09*flute, height: .18+.29*bell+.12*flute};
		};
		sheet(mesh, length, rings, (u,v,p) => {
			const {bell, half, height} = rim(u);
			const scute = .035*Math.pow(.5+.5*Math.cos(6*tau*v+1.4*Math.sin(u*10*Math.PI+phase)), 5);
			p.set((u-.5)*1.48, .025+height*v,
				side*(.035+half*Math.sin(v*1.43)+bell*scute));
			return [v, 0, u];
		});
		// The two fleshy lobes fold over the chalk edge. A dark slit remains at the hinge.
		sheet(mesh, length, rings, (u,v,p) => {
			const {bell, half, height} = rim(u);
			p.set((u-.5)*1.49, height*(.68+.35*v)+.13*bell*Math.sin(v*Math.PI)+.025,
				side*(.012*bell+half*v*(.72+.28*bell)));
			return [v, 1, u];
		});
	}
	return mesh.build();
}

export function scrollColony(rng, lod) {
	const mesh = new MeshBuilder(), phase = rng()*tau;
	const arcs = [40,26,17][lod], ribs = [8,6,4][lod];
	// Interleaving, flared laminae fold around a common attachment, with scalloped lips.
	for (let i=0; i<8; i++) {
		const dir = phase + i*2.39996, spread = 2.5 + rng()*.7, offset = i/7;
		const radius=.54+.34*offset, rise=.44-.19*offset;
		sheet(mesh, arcs, ribs, (u,v,p) => {
			const a=dir+(u-.5)*spread+.64*v;
			const lobe=Math.pow(Math.max(.002,Math.sin(Math.PI*u)), .68);
			const r=.045+.16*offset+v*radius*(.16+.84*lobe);
			const folds=Math.cos(u*tau*3+dir+v*.68)+.42*Math.sin(u*tau*7+dir);
			const lip=.072*folds*v*v*lobe;
			p.set(r*Math.cos(a), .025+v*(rise+.19*lobe)+.12*v*v*v+lip, r*Math.sin(a));
			return [v, i/8, u];
		});
	}
	return mesh.build();
}

export function latticeFan(rng, lod) {
	const mesh=new MeshBuilder(), phase=rng()*tau;
	const layers=[10,8,6][lod], subdivisions=[38,25,16][lod];
	function point(u,v) {
		const edge=1+.12*Math.cos(u*8+phase)+.09*Math.sin(u*11-phase);
		const a=u*(1.01+.10*Math.sin(v*3+phase));
		const bow=.12*Math.sin(u*4+phase)+.08*Math.sin(u*9-phase);
		return new Vector3(v*(Math.sin(a)*edge+.11*Math.sin(v*3+phase)),
			.12+v*edge*(.47+.83*Math.cos(a)), v*(bow+.08*Math.sin(v*5+u*3)));
	}
	const stem=point(0,.08);
	tube(mesh,[new Vector3(),new Vector3(.008,.09,0),stem],[.043,.027,.017],{sides:8});
	let previous=[stem];
	for(let j=1;j<=layers;j++){
		const v=j/layers, n=Math.max(3,Math.round(subdivisions*v**1.16));
		const next=[];
		for(let i=0;i<n;i++){
			const u=-1+2*(i+.26*Math.sin(i*12.31+j*3.71+phase))/(n-1);
			const tip=point(u,v+.022*Math.sin(i*3.35+j));
			const k=Math.round((previous.length-1)*i/(n-1));
			const base=previous[k],mid=base.clone().lerp(tip,.55);
			mid.x+=.014*Math.sin(phase+j*3+i);mid.z+=.009*Math.cos(phase+i);
			const r=.0032+.009*(1-v)**1.4;
			tube(mesh,[base,mid,tip],[r*1.24,r,r*.86],{sides:lod===0?5:4});
			if(i>0&&k>0&&(i+2*j)%3!==0){
				const start=previous[k-1], knot=start.clone().lerp(tip,.56);knot.y-=.014;
				tube(mesh,[start,knot,tip],[r*.62,r*.48,r*.55],{sides:4});
			}
			next.push(tip);
		}
		previous=next;
	}
	return mesh.build();
}

// Undercut coastal limestone, built from uneven bedding planes and vertical fracture flutes.
// The foot and crown share the same angular outline across levels for the collision height stamp.
export function terrace(rng,lod) {
	const mesh=new MeshBuilder(), sides=[64,40,24][lod], phase=rng()*tau;
	const profile=[[0,.78],[.11,1],[.25,.92],[.32,.71],[.47,.75],[.52,.93],[.60,.96],[.68,.72],[.83,.68],[.88,.81],[.96,.76],[1.01,.56],[1.045,.28],[1.05,.001]];
	sheet(mesh,sides,profile.length-1,(u,v,p)=>{
		const [h,base]=profile[Math.round(v*(profile.length-1))], a=u*tau;
		const fracture=.09*Math.sin(3*a+phase)+.06*Math.cos(5*a-phase)+.04*Math.sin(11*a+h*2);
		const r=base*(1+fracture);
		p.set(1.34*r*Math.cos(a)+.16*h,1.2*h+base*(.055*Math.sin(3*a+phase)+.035*Math.sin(7*a)),r*.85*Math.sin(a));
		return [v,0,u];
	},false);
	// The sheet parametrization runs around the outside from bottom to top.
	for(let i=0;i<mesh.index.length;i+=3) [mesh.index[i+1],mesh.index[i+2]]=[mesh.index[i+2],mesh.index[i+1]];
	for(let i=0;i<mesh.normal.length;i++)mesh.normal[i]*=-1;
	return mesh.build();
}

// Corymbose Acropora: horizontal scaffold, strong upright terminal branches and
// much smaller radial buds. Sample the full skeleton at every LOD, then omit buds.
export function corymbose(rng,lod) {
	const mesh=new MeshBuilder(), phase=rng()*tau, sides=[8,6,4][lod];
	function limb(a,b,r,s,terminal) {
		const mid=a.clone().lerp(b,.54);
		mid.y-=a.distanceTo(b)*.055;
		tube(mesh,[a,mid,b],[r,r*.70+s*.30,s],{
			sides,cap:true,capLength:.66,data:(_,t)=>[t,terminal?1:0,0],
		});
	}
	const root=new Vector3(0,.015,0), hub=new Vector3(.025,.17,-.009);
	limb(root,hub,.093,.074,false);
	for(let i=0;i<10;i++){
		const a=phase+i*2.39996, length=.24+rng()*.34, h=.22+rng()*.20;
		const shoot=new Vector3(Math.cos(a)*length,h,Math.sin(a)*length);
		limb(hub,shoot,.056,.03,false);
		for(let j=0;j<5;j++){
			const t=.19+j*.185, base=hub.clone().lerp(shoot,t);
			const b=a+(j%2?1:-1)*(.68+rng()*.44), reach=.085+.12*rng();
			const tip=base.clone().add(new Vector3(Math.cos(b)*reach,.11+rng()*.13,Math.sin(b)*reach));
			limb(base,tip,.030,.012,true);
			for(let k=0;k<4;k++){
				const q=phase+k*2.4+j, height=.042+rng()*.060;
				if(lod===2 || (lod===1 && k%2))continue;
				const p=base.clone().lerp(tip,.28+.155*k);
				const bud=p.clone().add(new Vector3(.037*Math.cos(q),height,.037*Math.sin(q)));
				limb(p,bud,.014,.006,true);
			}
		}
	}
	return mesh.build();
}

// Each cup grows from the side of its parent. The outer wall, fleshy rim and
// sunken oral disc share connected rings. Radial septa run down into the mouth.
export function chaliceGarden(rng,lod){
 const mesh=new MeshBuilder(),phase=rng()*tau;
 const sides=[64,36,18][lod],rings=[12,8,6][lod];
 for(let j=0;j<11;j++){
  const a=phase+j*2.39996,spread=.17*Math.sqrt(j);
  const x=spread*Math.cos(a),z=spread*Math.sin(a),h=.32+.19*rng()-.085*spread;
  const r=.19+.095*rng(),tilt=.20+.31*spread,offset=rng()*tau;
  sheet(mesh,sides,rings,(u,v,p)=>{
   const t=-u*tau,outer=v<=.5,w=outer?v*2:(1-v)*2;
   const ridge=Math.cos(t*24+offset+.45*w);
   const edge=1+.085*Math.sin(5*t+offset)+.056*Math.cos(3*t-offset);
   const radius=r*edge*(outer?.29+.71*w**1.3:.046+.94*w)* (1+.027*ridge*w);
   const y=outer?h*w:h*(.66+.34*w*w)+.018*(ridge+1)*w*(1-w);
   const reach=(outer?w:1)*.082;
   p.set(x+Math.cos(a)*reach+radius*Math.cos(t),y+tilt*radius*Math.cos(a-t),z+Math.sin(a)*reach+radius*Math.sin(t));
   return [outer?w:.55+.45*w,outer?0:1,(1+ridge)*.5];
  },false);
 }
 return mesh.build();
}

// The convolutions displace the skeleton as well as its shading. Evaluate the
// field in local 3D coordinates to keep the valleys continuous over the crown.
export function ridgedBrain(rng,lod){
 const mesh=new MeshBuilder(),phase=rng()*tau,h=.44+rng()*.10;
 sheet(mesh,[120,64,24][lod],[44,21,9][lod],(u,v,p)=>{
  const a=-tau*u,b=Math.PI*.5*v,cs=Math.cos(b),sn=Math.sin(b);
  const x=cs*Math.cos(a),z=cs*Math.sin(a);
  const field=8.8*x+4.5*sn+1.65*Math.sin(3.8*z+phase)+1.26*Math.sin(4.2*x-4.6*z+sn*2.4);
  const ridge=.5+.5*Math.cos(field*Math.PI);
  const bump=(.010+.025*ridge**1.65)*Math.min(1,v*9);
  const shoulder=(.51+bump)*cs**.84*(1+.038*Math.sin(a*3+phase)*cs);
  p.set(shoulder*Math.cos(a),-.025+h*sn+bump*sn,shoulder*Math.sin(a));
  return [sn,0,ridge];
 },false);
 return mesh.build();
}
