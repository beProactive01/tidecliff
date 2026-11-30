// Offline art import. NODE_PATH may point to the authoring install of glTF
// Transform 4, meshoptimizer and sharp. Source files and licenses are in SOURCES.json.
const {NodeIO} = require('@gltf-transform/core');
const {ALL_EXTENSIONS} = require('@gltf-transform/extensions');
const {prune, dedup, transformPrimitive, compactPrimitive, simplify, dequantize, weld, join, textureCompress} = require('@gltf-transform/functions');
const sharp=require('sharp');
const {MeshoptDecoder,MeshoptSimplifier}=require('meshoptimizer');
const path=require('node:path');
const [kind,source,dest]=process.argv.slice(2);
const quad=kind==='goat',bat=kind==='bat',toad=kind==='toad';

async function main(){
 await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
 const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
 const doc=await io.read(source),r=doc.getRoot(),buffer=r.listBuffers()[0];
 if(kind==='pine'){
  await doc.transform(dequantize(),prune());
  for(const ext of r.listExtensionsUsed())if(ext.extensionName==='EXT_meshopt_compression')ext.dispose();
  await io.write(dest,doc);return;
 }
 if(!quad&&!bat&&!toad)throw Error('Unknown specimen '+kind);
 const srcNodes=r.listNodes().slice(),oldMeshes=r.listMeshes().slice(),mesh=doc.createMesh(kind);
 const prims=[];
 for(const node of srcNodes){
  for(const p of node.getMesh()?.listPrimitives()||[]){
   if(p.getMode()!==4||!p.getAttribute('NORMAL'))continue;
   transformPrimitive(p,node.getWorldMatrix());
   const xyz=p.getAttribute('POSITION').getArray();
   if(toad){
    // The museum specimen rests on a green display plinth. The top plane
    // ranges from 15 to 17 scan units. Preserve only the animal above it.
    const src=p.getIndices().getArray(),out=[];
    for(let i=0;i<src.length;i+=3)if([src[i],src[i+1],src[i+2]].every(j=>xyz[3*j+1]>17.9))out.push(src[i],src[i+1],src[i+2]);
    if(!out.length)continue;
    p.setIndices(doc.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(new Uint32Array(out)));compactPrimitive(p);
   }
   p.setAttribute('TANGENT',null);mesh.addPrimitive(p);prims.push(p);
  }
 }
 for(const node of srcNodes)node.dispose();
 for(const m of oldMeshes)m.dispose();
 const scene=r.listScenes()[0];const body=doc.createNode(kind).setMesh(mesh);scene.addChild(body);
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of prims){
  const attr=p.getAttribute('POSITION'),a=attr.getMin([]),b=attr.getMax([]);
  lo=lo.map((v,j)=>Math.min(v,a[j]));hi=hi.map((v,j)=>Math.max(v,b[j]));
 }
 const scale=quad?.98/(hi[1]-lo[1]):bat?.79/(hi[2]-lo[2]):.245/(hi[2]-lo[2]);
 const mid=lo.map((v,j)=>(v+hi[j])*.5);
 for(const p of prims){
  // Convert standing goat/toad or vertically posed bat to our +Z heading.
  const matrix=bat?[0,scale,0,0, 0,0,scale,0, scale,0,0,0, -mid[2]*scale,.26-mid[0]*scale,-mid[1]*scale,1]:
    [scale,0,0,0, 0,scale,0,0, 0,0,scale,0, -mid[0]*scale,-lo[1]*scale,-mid[2]*scale,1];
  transformPrimitive(p,matrix);
 }
 await doc.transform(prune(),dedup());
 if(toad)await doc.transform(join(),weld());
 if(bat)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:.28,error:.008}));
 if(toad){
  for(const p of r.listMeshes().flatMap(m=>m.listPrimitives())){
   const original=new Uint32Array(p.getIndices().getArray());
   const [idx]=MeshoptSimplifier.simplifyWithAttributes(original,p.getAttribute('POSITION').getArray(),3,p.getAttribute('TEXCOORD_0').getArray(),2,[.03,.03],null,Math.max(30,3*Math.floor(original.length*.094/3)),.09,['Permissive','Prune']);
   p.setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR').setArray(idx));compactPrimitive(p);
  }
 }
 await doc.transform(textureCompress({encoder:sharp,resize:[1024,1024]}));
 if(!toad){
  const jointNames=quad?['root','neck','foreL','foreR','rearL','rearR','shinFL','shinFR','shinRL','shinRR']:['body','wingL','wingR','tipL','tipR'];
  const pivots=quad?[[0,0,0],[0,.56,.34],[-.095,.54,.28],[.095,.54,.28],[-.10,.55,-.40],[.10,.55,-.40],
    [-.095,.25,.28],[.095,.25,.28],[-.10,.24,-.42],[.10,.24,-.42]]:
    [[0,0,0],[-.035,.26,.051],[.035,.26,.051],[-.19,.258,.043],[.19,.258,.043]];
  const parents=quad?[-1,0,0,0,0,0,2,3,4,5]:[-1,0,0,1,2];
  const joints=pivots.map((v,i)=>doc.createNode(jointNames[i]).setTranslation(v.map((k,j)=>k-(parents[i]<0?0:pivots[parents[i]][j]))));
  for(let i=0;i<joints.length;i++)(parents[i]<0?scene:joints[parents[i]]).addChild(joints[i]);
  const accessor=(name,type,array)=>doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
  const bind=pivots.flatMap(([x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]);
  const skin=doc.createSkin('Tidecliff field rig').setSkeleton(joints[0]).setInverseBindMatrices(accessor('inverseBindMatrices','MAT4',new Float32Array(bind)));
  joints.forEach(j=>skin.addJoint(j));body.setSkin(skin);
  const smooth=(x,min,max)=>{const u=Math.min(1,Math.max(0,(x-min)/(max-min)));return u*u*(3-2*u);};
  for(const p of mesh.listPrimitives()){
   const xyz=p.getAttribute('POSITION').getArray(),ids=new Uint16Array(xyz.length*4/3),weights=new Float32Array(ids.length);
   for(let i=0;i<xyz.length/3;i++){
    const [x,y,z]=xyz.subarray(i*3,i*3+3),side=x>0?1:0;
    if(bat){
     const w=smooth(Math.abs(x),.026,.065),tip=smooth(Math.abs(x),.14,.24);
     ids.set([0,1+side,3+side,0],i*4);weights.set([1-w,w*(1-tip),w*tip,0],i*4);
    }else{
     const leg=2+side+(z<0?2:0),w=(1-smooth(y,.35,.56))*smooth(Math.abs(z),.10,.20),lower=1-smooth(y,.18,.30);
     const neck=smooth(z,.26,.54)*smooth(y,.40,.60);
     ids.set([0,leg,leg+4,1],i*4);weights.set([(1-w)*(1-neck),w*(1-lower),w*lower,(1-w)*neck],i*4);
    }
   }
   p.setAttribute('JOINTS_0',accessor('joints','VEC4',ids));p.setAttribute('WEIGHTS_0',accessor('weights','VEC4',weights));
  }
  for(const clip of quad?['walk','idle']:['flight']){
   const anim=doc.createAnimation(clip),duration=clip==='walk'?.96:clip==='flight'?.32:4;
   const times=Array.from({length:25},(_,i)=>duration*i/24),input=accessor('time','SCALAR',new Float32Array(times));
   for(let j=1;j<joints.length;j++){
    if(clip==='idle'&&j!==1)continue;
    const values=times.flatMap(t=>{
     const phase=t/duration*Math.PI*2;
     let angle;
     if(bat){const sign=j%2?-1:1;angle=sign*(j<=2?.53*Math.sin(phase)-.09:.30*Math.sin(phase-.85)-.12);}
     else if(j===1)angle=clip==='idle'?.095*(1-Math.cos(phase)):.035*Math.sin(phase*2);
     else {const leg=(j-2)%4,cycle=phase+([0,Math.PI,Math.PI,0][leg]);angle=j<6?.29*Math.sin(cycle):.32*Math.max(0,-Math.cos(cycle));}
     const q=Math.sin(angle*.5);return bat?[0,0,q,Math.cos(angle*.5)]:[q,0,0,Math.cos(angle*.5)];
    });
    const sampler=doc.createAnimationSampler().setInput(input).setOutput(accessor('rotation','VEC4',new Float32Array(values)));
    anim.addSampler(sampler).addChannel(doc.createAnimationChannel().setSampler(sampler).setTargetNode(joints[j]).setTargetPath('rotation'));
   }
  }
 }
 await doc.transform(prune(),dedup());
 await io.write(dest,doc);console.log(path.basename(dest),r.listMeshes().flatMap(m=>m.listPrimitives()).reduce((n,p)=>n+p.getIndices().getCount()/3,0),'triangles');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
