// Run with node, using the installed ego-browser CLI to test the actual static distribution.
// Each branch gets its own ephemeral localhost origin, independent of the player's save.
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=resolve(process.argv[2]||resolve(root,'dist'));
const mime={'.js':'application/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.ogg':'audio/ogg'};
await stat(resolve(dist,'index.html'));
for(const ending of [0,1]){
 const server=createServer(async(req,res)=>{
  try{
   const path=resolve(dist,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/\/$/,'/index.html'));
   if(!path.startsWith(dist+sep))throw Error();
   const info=await stat(path);if(!info.isFile())throw Error();
   res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','content-length':info.size});
   const stream=createReadStream(path);res.on('close',()=>stream.destroy());stream.pipe(res);
  }catch{res.writeHead(404);res.end();}
 });
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{
  const url='http://127.0.0.1:'+server.address().port+'/';
  const script=`
const base=${JSON.stringify(root)};
const {playVoyage}=await import(base+'tools/check-playthrough.mjs'),{navigatorFor}=await import(base+'tools/walk-route.mjs');
const {recipeList,pieces}=await import(base+'src/expedition/Voyage.js');
const space=await taskSpace('海岛上的日子发行包连续走查'),page=space.page('p1');
const start=async()=>{await page.goto(${JSON.stringify(url)});await page.waitForFunction(()=>window.__ui?.startEl?.classList.contains('is-on'),undefined,{timeout:180000});await page.click('loc=css:[data-mode=story]');};
await start();
await page.evaluate(({walk,run,options})=>{
 window.campaignNavigator=(0,eval)('('+walk+')');
 setTimeout(()=>{const a=window.__app;a.engine.stop();const audio=a.player.audio;a.player.audio=null;
 try{window.resultQA=(0,eval)('('+run+')')(options);a.expedition.save();}
 catch(e){window.resultQA={error:e.stack,stage:window.campaignStage};}
 finally{a.player.audio=audio;}},0);
},{walk:navigatorFor.toString(),run:playVoyage.toString(),options:{recipes:recipeList,pieces,ending:${ending},hostile:${Boolean(ending)},walk:true}});
await page.waitForFunction(()=>window.resultQA,undefined,{timeout:240000});
const result=await page.evaluate(()=>window.resultQA);if(result.error)throw Error(JSON.stringify(result));
await start();const save=await page.evaluate(()=>{const a=window.__app,g=a.expedition;a.engine.stop();g.book.open('海图');return {ending:g.state.ending,entries:g.state.journal.length,chart:!!g.book.body.querySelector('canvas'),pieces:g.state.pieces.length,hull:g.state.hull};});
if(save.ending!==result.ending||save.entries!==result.entries||!save.chart||save.pieces!==result.worldObjects)throw Error('读档或海图不一致');
console.log(JSON.stringify({journey:result,restored:save}));
`;
  await new Promise((ok,fail)=>{const child=spawn('ego-browser',['nodejs'],{stdio:['pipe','inherit','inherit']});child.on('error',fail);child.on('exit',c=>c===0?ok():fail(Error('浏览器验收退出 '+c)));child.stdin.end(script);});
 }finally{server.closeAllConnections();await new Promise(ok=>server.close(ok));}
}
