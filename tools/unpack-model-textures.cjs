// Offline import step. NODE_PATH may point to an authoring install of three and pngjs.
// Expand embedded BasisU images into ordinary glTF images; preserve author mesh, UVs and nodes.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module');
const {PNG}=require('pngjs');
const base=path.resolve(path.dirname(require.resolve('three')),'../examples/jsm/libs/basis');
const source=path.join(base,'basis_transcoder.js'),factory=new Module(source,module);
factory.filename=source;factory.paths=module.paths;factory._compile(fs.readFileSync(source,'utf8'),source);
const directory=path.join(__dirname,'../public/models/tidecliff');
(async()=>{
 const basis=await factory.exports({wasmBinary:fs.readFileSync(path.join(base,'basis_transcoder.wasm'))});basis.initializeBasis();
 const manifest=JSON.parse(fs.readFileSync(path.join(directory,'SOURCES.json')));
 for(const name of fs.readdirSync(directory).filter(n=>n.endsWith('.glb'))){
  const dest=path.join(directory,name),buf=fs.readFileSync(dest),jlen=buf.readUInt32LE(12);
  const doc=JSON.parse(buf.subarray(20,20+jlen)),bin=buf.subarray(28+jlen);
  if(!doc.extensionsRequired?.includes('KHR_texture_basisu'))continue;
  const chunks=[],views=doc.bufferViews,images=new Map(doc.images.map(i=>[i.bufferView,i]));let size=0;
  for(let i=0;i<views.length;i++){
   const view=views[i],pos=view.byteOffset||0;let bytes=bin.subarray(pos,pos+view.byteLength);const img=images.get(i);
   if(img?.mimeType==='image/ktx2'){
    const ktx=new basis.KTX2File(new Uint8Array(bytes)),width=ktx.getWidth(),height=ktx.getHeight();
    const data=Buffer.alloc(width*height*4);
    try{if(!ktx.startTranscoding()||!ktx.transcodeImage(data,0,0,0,13,0,-1,-1))throw Error(name+' '+i);}
    finally{ktx.close();ktx.delete();}
    bytes=PNG.sync.write({width,height,data},{deflateLevel:4});img.mimeType='image/png';
   }
   view.byteOffset=size;view.byteLength=bytes.length;chunks.push(bytes);size+=bytes.length;
   if(size%4){const pad=Buffer.alloc(4-size%4);chunks.push(pad);size+=pad.length;}
  }
  for(const t of doc.textures||[])if(t.extensions?.KHR_texture_basisu){t.source=t.extensions.KHR_texture_basisu.source;delete t.extensions.KHR_texture_basisu;}
  for(const k of ['extensionsUsed','extensionsRequired'])if(doc[k])doc[k]=doc[k].filter(e=>e!=='KHR_texture_basisu');
  doc.buffers[0].byteLength=size;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const h=Buffer.alloc(20),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+size,8);h.writeUInt32LE(json.length,12);h.write('JSON',16);bh.writeUInt32LE(size);bh.write('BIN\0',4);
  const out=Buffer.concat([h,json,bh,...chunks]);fs.writeFileSync(dest,out);manifest.files[name]=require('node:crypto').createHash('sha256').update(out).digest('hex');
 }
 fs.writeFileSync(path.join(directory,'SOURCES.json'),JSON.stringify(manifest,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
