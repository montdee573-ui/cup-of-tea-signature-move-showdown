import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const {chromium}=await import(process.env.SIGDUEL_PLAYWRIGHT_MODULE??"playwright-core");
const root=resolve("dist/public");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".woff2":"font/woff2",".json":"application/json",".mp3":"audio/mpeg"};
test("idle review flag, route placement, pause and accessible motion",{timeout:120000},async()=>{
 let browser,server;
 try{
 server=createServer(async(req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  if(path.startsWith("/api/")){res.writeHead(503,{"content-type":"application/json"});res.end(JSON.stringify({error:"Synthetic preview: service gated"}));return;}
  try{
   const file=resolve(root,"."+decodeURIComponent(path));
   if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
   let selected=file;
   if(!extname(file)||!(await stat(file).catch(()=>null))?.isFile()){
    if(extname(file)){res.writeHead(404);res.end();return;}selected=resolve(root,"index.html");
   }
   res.writeHead(200,{"content-type":mime[extname(selected)]??"application/octet-stream"});res.end(await readFile(selected));
  }catch{res.end();}
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.SIGDUEL_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 const active=process.env.SIGDUEL_EXPECT_IDLE==='true';
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'no-preference'});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/');await page.locator('#contest-main main h1').first().waitFor();
  const panel=page.getByTestId('idle-motion-review');
  if(!active){assert.equal(await panel.count(),0);await page.close();continue;}
  await panel.waitFor();await panel.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('[data-testid="idle-motion-review"]')?.getAttribute('data-motion')==='running',{},{timeout:15000});
  assert.equal(await panel.getAttribute('data-cue'),'home');
  assert.equal(await panel.locator('img').first().evaluate(i=>i.complete&&i.naturalWidth>0),true);
  const bounds=await panel.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1);
  assert.equal(await page.locator('#contest-main main h1').first().isVisible(),true);
  await panel.getByRole('button',{name:'Pause idle motion'}).click();assert.equal(await panel.getAttribute('data-motion'),'paused');
  await page.reload();await panel.getByRole('button',{name:'Resume idle motion'}).waitFor();
  await panel.getByRole('button',{name:'Resume idle motion'}).click();await page.locator('#contest-main main h1').first().click();
  await panel.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('[data-testid="idle-motion-review"]')?.getAttribute('data-motion')==='running',{},{timeout:15000});
  await page.evaluate(()=>{const modal=document.createElement('dialog');modal.id='test-idle-modal';modal.textContent='Review only';document.body.append(modal);modal.showModal();});
  await page.waitForFunction(()=>document.querySelector('[data-testid="idle-motion-review"]')?.getAttribute('data-motion')==='paused');
  await page.evaluate(()=>document.querySelector('#test-idle-modal')?.remove());
  await page.emulateMedia({reducedMotion:'reduce'});await panel.getByText('Reduced motion is enabled.').waitFor();assert.equal(await panel.getAttribute('data-motion'),'paused');
  for(const [path,cue] of [['/create','create'],['/gallery','vote'],['/championship','championship'],['/promoter','promoter']]){await page.goto(base+path);await panel.waitFor();assert.equal(await panel.getAttribute('data-cue'),cue);assert.equal(await panel.getAttribute('data-motion'),'paused');}
  await page.goto(base+'/submit');await page.locator('#contest-main').waitFor();assert.equal(await panel.count(),0);
  await page.close();
 }
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
});
