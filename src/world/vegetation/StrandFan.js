import { BufferGeometry, Float32BufferAttribute, Mesh, Vector3, Color } from '../../engine/index.js';
import { standard } from '../../materials/Materials.js';
import { mulberry32 } from '../../util/Noise.js';

let prototype;
export function strandFan(){
	if(prototype)return prototype;
	const rng=mulberry32(6918), pos=[],colors=[],uv=[],indices=[], axis=new Vector3(0,1,0);
	const stem=new Color(0x697b3e), spine=new Color(0xa2ae57), leaf=new Color(), p=new Vector3();
	function vertex(point,color,u,v){
		pos.push(point.x,point.y,point.z);colors.push(color.r,color.g,color.b);uv.push(u,v);
	}
	function petiole(a,b,r){
		const start=pos.length/3,d=b.clone().sub(a).normalize(),right=d.clone().cross(axis).normalize(),up=d.clone().cross(right);
		for(let row=0;row<=3;row++)for(let k=0;k<6;k++){
			const t=row/3,theta=k*Math.PI/3;
			p.copy(a).lerp(b,t).addScaledVector(right,r*(1-.65*t)*Math.cos(theta)).addScaledVector(up,r*(1-.65*t)*Math.sin(theta));
			p.y+=.052*Math.sin(Math.PI*t);vertex(p,stem,t,k/6);
			if(row<3){const v=start+row*6+k,n=start+row*6+(k+1)%6;indices.push(v,n,v+6,n,n+6,v+6);}
		}
	}
	for(let j=0;j<13;j++){
		const angle=j*2.39996+rng()*.47,radial=new Vector3(Math.cos(angle),0,Math.sin(angle)),side=new Vector3(-radial.z,0,radial.x);
		const old=j/12,r=.40+old*.52+rng()*.17,len=.59+rng()*.30;
		const base=radial.clone().multiplyScalar(.028), hub=radial.clone().multiplyScalar(r);
		hub.y=1.24-.55*old+rng()*.26;
		petiole(base,hub,.024);
		const tint=new Color([0x67873c,0x82973e,0x52783d,0x8ba249][j%4]),ribs=22;
		for(let k=0;k<ribs;k++){
			const split=.63+.24*rng(), sag=.045+.075*rng(), start=pos.length/3;
			for(let row=0;row<=5;row++)for(let col=0;col<3;col++){
				const v=[0,.30,.60,split,.91,1][row];
				// Leaflets share a pleated basal web and part into pointed, drooping tips.
				const narrow=row<4?1:row===4?.76:.035;
				const u=(k+.5+(col-1)*.5*narrow)/ribs, theta=(u-.5)*3.48;
				const rr=len*v*(.87+.13*Math.cos(theta)), mid=col===1?1:0;
				p.copy(hub).addScaledVector(side,rr*Math.sin(theta)).addScaledVector(radial,rr*(.28+.46*old)*Math.cos(theta));
				p.y+=rr*Math.cos(theta)*(.90-.22*old)+.042*mid*v-sag*v**4-.09*old*v*v;
				leaf.copy(tint).lerp(spine,.22*mid+.11*v).multiplyScalar(.69+.36*v);
				vertex(p,leaf,u,v);
				if(row<5&&col<2){const i=start+row*3+col;indices.push(i,i+3,i+1,i+1,i+3,i+4);}
			}
		}
	}
	const geo=new BufferGeometry();geo.setAttribute('position',new Float32BufferAttribute(pos,3));geo.setAttribute('color',new Float32BufferAttribute(colors,3));
	geo.setAttribute('uv',new Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
	const mat=standard({name:'Pleated strand palm',vertexColors:true,side:'double',roughness:.69,
		surface:`let grain=sin(in.uv.x*1510.+in.uv.y*8.);
		s.albedo*=.96+.04*grain; s.translucency=s.albedo*vec3f(.74,1.,.43)*(.07+.21*max(0.,dot(-in.N,frame.sunDir)));`});
	prototype=new Mesh(geo,mat);return prototype;
}
