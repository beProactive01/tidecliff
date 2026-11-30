import { BufferGeometry, Float32BufferAttribute, Group, Mesh, Color, Vector3, CatmullRomCurve3 } from '../engine/index.js';
import { standard } from '../materials/Materials.js';

const paint = new Map();
function surfaceMaterial(skin) {
	if (!paint.has(skin)) {
		const feather = `
	let vane = abs(in.uv.y-.5)*2.;
	let barbs = sin(115.*in.uv.x + 24.*vane);
	let rachis = (1.-smoothstep(.018,.048,vane))*.14;
	s.albedo *= .94+.045*barbs+rachis;
	s.roughness = .75+.10*vane;
`;
		const dermis = `
	let q = in.uv * vec2f(42.,18.);
	let row = floor(q.y);
	let cell = fract(q+vec2f(.5*row,0.))-.5;
	let rim = smoothstep(.32,.51,length(cell*vec2f(.95,1.15)));
	let stripe = sin(p.z*68.+5.*sin(p.x*17.)+p.y*36.);
	s.albedo *= mix(vec3f(.98,1.01,.96),vec3f(.62,.68,.60),rim) * (.95+.06*stripe);
	s.roughness = .57+.21*rim;
`;
		const foliage = `
 let mid=abs(in.uv.y-.5)*2.;
 let minor=pow(max(0.,cos(in.uv.x*100.-mid*17.)),9.)*.065;
 s.albedo*=.94+minor+.08*(1.-smoothstep(.01,.045,mid));
 s.roughness=.61+.09*mid;
 s.translucency=s.albedo*.12;
`;
  const elytra = `
 let groove=sin(in.uv.y*174.0+3.*sin(in.uv.x*13.));
 let edge=1.-abs(dot(in.N,in.V));
 s.albedo*=mix(vec3f(.85,1.,.9),vec3f(.70,.86,1.2),edge)*(.96+.035*groove);
 s.metalness=.18;s.roughness=.34+.05*groove;
`;
  const chitin = `
 let groove=sin(in.uv.x*126.+sin(in.uv.y*29.));
 s.albedo*=.96+.04*groove;s.roughness=.49+.09*groove;
`;
  const jelly = `
 let edge=pow(1.-abs(dot(in.N,in.V)),2.);
 s.alpha=.26+.49*edge+.10*(1.-in.uv.y);
 s.roughness=.27;s.albedo*=.83+.18*edge;
`;
  const mantle = `
	let spot = sin(p.x*47.+3.*sin(p.z*39.))*sin(p.z*83.+p.y*49.);
	let freckle = smoothstep(.34,.80,spot);
	s.albedo *= mix(vec3f(.96,.91,.86),vec3f(.55,.39,.31),freckle);
	s.roughness = .47+.16*freckle;
`;
		const shell = `
	let m = sin(p.z*211.+sin(p.x*103.))*sin(p.x*167.+p.y*124.);
	let calcite = smoothstep(.70,.93,m);
	s.albedo *= .94+.10*m;
	s.albedo = mix(s.albedo,vec3f(.76,.63,.42),.19*calcite);
	s.roughness=.39+.20*calcite;
`;
		const fur = `
	let flow = in.uv.x*92.0+sin(in.uv.y*43.0)*1.9;
	let strand = sin(in.uv.y*1280.0+flow)*sin(flow*.23);
	s.albedo *= 1.0+.12*strand;
	s.roughness=.87;
`;
		const amphibian = `
 let spots=sin(p.x*136.+2.*sin(p.z*67.))*sin(p.z*94.+p.y*65.);
 let pore=sin(p.x*1700.+p.z*900.)*sin(p.z*1400.-p.y*650.);
 s.albedo*=mix(vec3f(.98,1.0,.90),vec3f(.51,.49,.34),smoothstep(.35,.87,spots))*(.98+.03*pore);
 s.roughness=.50+.10*spots;
`;
  const wing = `
	let vein=sin(in.uv.y*100.0+sin(in.uv.x*21.)*2.);
	s.albedo*=.96+.04*vein;
	s.roughness=.66;
`;
		paint.set(skin, standard({
			name: 'Coastal animal '+skin, transparent:skin==='jelly',depthWrite:skin!=='jelly',vertexColors: true, side: 'double',
			roughness: skin === 'feather' ? .77 : .48,
			varyings: { skinPoint:'vec3f' }, vertex: 'o.skinPoint=v.position;',
			surface: 'let p=in.vs.skinPoint;'+(skin==='feather'?feather:skin==='scales'?dermis:skin==='shell'?shell:skin==='fur'?fur:skin==='elytra'?elytra:skin==='chitin'?chitin:skin==='foliage'?foliage:skin==='jelly'?jelly:skin==='amphibian'?amphibian:skin==='wing'?wing:mantle),
		}));
	}
	return paint.get(skin);
}

// Build contiguous surfaces around curved anatomical centre lines. All colours
// of each moving part share one indexed mesh and one draw.
export function sculpt(skin) {
	const root = new Group(), parts = new Map(), palette = new Map();
	let current;
	function joint(name='', origin=[0,0,0]) {
		if (!parts.has(name)) parts.set(name,{name,origin,pos:[],rgb:[],uv:[],idx:[]});
		current=parts.get(name);
	}
	function ring(path, sections, tint, rings=20, sides=16) {
		const axis = new CatmullRomCurve3(path.map(p=>new Vector3(...p)));
		const first=current.pos.length/3;
		let previous;
		for(let i=0;i<=rings;i++) {
			const u=i/rings, center=axis.getPoint(u), tangent=axis.getTangent(u);
			const side=previous ? previous.clone() : new Vector3(1,0,0);
			side.addScaledVector(tangent,-side.dot(tangent));
			if(side.lengthSq()<.00001)side.set(0,1,0).cross(tangent);
			side.normalize();previous=side;
			const up=new Vector3().crossVectors(tangent,side).normalize();
			const [w,h]=sections(u);
			for(let j=0;j<sides;j++) {
				const v=2*Math.PI*j/sides;
				const p=center.clone().addScaledVector(side,w*Math.cos(v)).addScaledVector(up,h*Math.sin(v));
				current.pos.push(p.x-current.origin[0],p.y-current.origin[1],p.z-current.origin[2]);
				const hex=typeof tint==='function'?tint(u,v):tint;
				if(!palette.has(hex))palette.set(hex,new Color(hex));
				const c=palette.get(hex);current.rgb.push(c.r,c.g,c.b);current.uv.push(u,j/sides);
				if(i<rings) {
					const a=first+i*sides+j,b=first+i*sides+(j+1)%sides;
					current.idx.push(a,b,a+sides,b,b+sides,a+sides);
				}
			}
		}
	}
	// An indexed sheet for patagia, ears and patterned insect wings. Coordinates
	// are evaluated in model space, then made local to the current moving joint.
	function patch(columns,rows,point,tint) {
		const start=current.pos.length/3;
		for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
			const u=i/columns,v=j/rows;
			const p=point(u,v), hex=typeof tint==='function'?tint(u,v):tint;
			if(!palette.has(hex))palette.set(hex,new Color(hex));
			const c=palette.get(hex);
			current.pos.push(p[0]-current.origin[0],p[1]-current.origin[1],p[2]-current.origin[2]);
			current.rgb.push(c.r,c.g,c.b);current.uv.push(u,v);
			if(i<columns&&j<rows){
				const a=start+j*(columns+1)+i,b=a+columns+1;
				current.idx.push(a,b,a+1,a+1,b,b+1);
			}
		}
	}
	function body(path,width,height,color,rings=24,sides=24) {
		ring(path,u=>{const f=Math.pow(Math.max(.001,Math.sin(Math.PI*u)),.66);return [width*f,height*f];},color,rings,sides);
	}
	function taper(path,start,end,color,flatten=1) {
		ring(path,u=>{const r=start*(1-u)+end*u;return [r,r*flatten];},color,Math.max(9,path.length*4),12);
	}
	function eye(x,y,z,r,side) {
		const globe=(xo,yo,zo,w,h,d,c)=>body([[xo,yo,zo-d],[xo,yo,zo+d]],w,h,c,10,14);
		globe(x,y,z,r*.76,r,r,0xc99a43);
		globe(x+side*r*.48,y,z,r*.48,r*.69,r*.68,0x100f10);
		globe(x+side*r*.77,y+r*.30,z+r*.18,r*.13,r*.16,r*.15,0xf4eee0);
	}
	function finish() {
		for(const part of parts.values()) {
			if(!part.idx.length)continue;
			const geo=new BufferGeometry();
			geo.setAttribute('position',new Float32BufferAttribute(part.pos,3));
			geo.setAttribute('uv',new Float32BufferAttribute(part.uv,2));
			geo.setAttribute('color',new Float32BufferAttribute(part.rgb,3));
			geo.setIndex(part.idx);geo.computeVertexNormals();
			const mesh=new Mesh(geo,surfaceMaterial(skin));mesh.castShadow=mesh.receiveShadow=true;
			if(part.name){const pivot=new Group();pivot.name=part.name;pivot.position.fromArray(part.origin);pivot.add(mesh);root.add(pivot);}
			else root.add(mesh);
		}
		return root;
	}
	joint();
	return {joint,body,taper,ring,patch,eye,finish};
}
