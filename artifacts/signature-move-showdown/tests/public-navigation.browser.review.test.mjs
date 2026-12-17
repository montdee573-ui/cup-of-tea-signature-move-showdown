import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const {chromium}=await import(process.env.SIGDUEL_PLAYWRIGHT_MODULE??"playwright-core");
const routes=[["/","Home"],["/how-to-play","How to Play"],["/create","Create a Card"],["/archive","Viral Reel Archive"],["/pro-athlete-cards","Pro Athlete Cards"],["/gallery","Vote"],["/championship","Championship Brackets"],["/final-showdown","Final Showdown"],["/merch","Merchandise"],["/promoter","Promotional Opportunities"],["/my-account","My Account"],["/rules","Help & Rules"]];
const root=resolve("dist/public");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".woff2":"font/woff2",".json":"application/json",".mp3":"audio/mpeg"};
test("built public app: 12 destinations, accountless navigation, mobile menu and keyboard review", {timeout:90000},async()=>{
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
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:850},reducedMotion:"reduce"});
  const external=[];
  await page.route("**/*",r=>{const url=r.request().url();if(!url.startsWith(base+"/")){external.push(url);return r.abort();}return r.continue();});
  await page.goto(base+"/");
  const nav=page.locator("#contest-navigation");
  assert.equal(await nav.getAttribute("aria-label"),"Main navigation");
  const menu=page.locator(".contest-menu-button");
  await page.locator("#contest-main main h1").waitFor();
  const skip=page.getByRole("link",{name:"Skip to main content"});
  await page.keyboard.press("Tab");assert.equal(await skip.evaluate(el=>el===document.activeElement),true);
  await page.keyboard.press("Enter");assert.equal(await page.locator("#contest-main").evaluate(el=>el===document.activeElement),true);
  const rhythm=page.getByTestId("rhythm-review");
  await rhythm.waitFor();
  assert.equal(await rhythm.locator("audio").evaluate(a=>a.paused),true);
  assert.equal(await rhythm.locator("audio").evaluate(a=>a.autoplay),false);
  await rhythm.locator("summary").click();
  assert.equal(await rhythm.getByLabel("Reduce rhythm visuals").isChecked(),true);
  await rhythm.getByRole("button",{name:"Play rhythm"}).click();
  await page.waitForFunction(()=>{const a=document.querySelector('[data-testid="rhythm-review"] audio');return a && !a.paused && a.currentTime>0;},{},{timeout:10000});
  await rhythm.getByLabel("Mute rhythm").check();
  assert.equal(await rhythm.locator("audio").evaluate(a=>a.muted),true);
  await rhythm.getByRole("button",{name:"Pause rhythm"}).click();
  assert.equal(await rhythm.locator("audio").evaluate(a=>a.paused),true);
  await rhythm.locator("summary").click();
  if(width===390){await menu.click();assert.equal(await menu.getAttribute("aria-expanded"),"true");await nav.getByRole("link",{name:"Home",exact:true}).focus();await page.keyboard.press("Escape");assert.equal(await menu.getAttribute("aria-expanded"),"false");assert.equal(await menu.evaluate(el=>el===document.activeElement),true);await menu.click();await nav.getByRole("link",{name:"Home",exact:true}).click();assert.equal(await menu.getAttribute("aria-expanded"),"false");assert.equal(await menu.evaluate(el=>el===document.activeElement),true);await menu.click();}
  assert.deepEqual(await nav.locator("a").allTextContents(),routes.map(r=>r[1]));
  assert.equal(await nav.locator('a[href^="/owner"],a[href^="/studio"],a[href="/review"]').count(),0);
  for(const [path,label] of routes){
   if(width===390&&await menu.getAttribute("aria-expanded")==="false")await menu.click();
   await nav.getByRole("link",{name:label,exact:true}).click();
   await page.waitForURL(base+path);
   await page.locator("#contest-main main h1").first().waitFor();
   assert.equal(await nav.locator('a[href="'+path+'"]').getAttribute("aria-current"),"page");
   assert.equal(await page.locator("#contest-main").count(),1);
   assert.equal(await page.locator("#contest-main a[href^='/owner'],#contest-main a[href='/studio/results'],#contest-main a[href='/review']").count(),0);
   if(width===390)assert.equal(await menu.getAttribute("aria-expanded"),"false");
  }
  await page.goto(base+"/my-account");await page.getByLabel("Private creator receipt link").fill("https://example.invalid/creator-cards/evil#token=not-correct");await page.getByRole("button",{name:"Open private creator card"}).click();await page.getByRole("alert").filter({hasText:"Paste the complete private creator link"}).waitFor();assert.equal(page.url(),base+"/my-account");
  assert.equal(external.some(url=>/clerk|\/sign-in|\/sign-up/i.test(url)),false,external.join("\n"));
  await page.close();
 }
 }finally{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));}
});

