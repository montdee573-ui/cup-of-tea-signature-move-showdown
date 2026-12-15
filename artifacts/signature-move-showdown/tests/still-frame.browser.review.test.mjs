import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createServer} from "node:http";
import {stripTypeScriptTypes} from "node:module";
const {chromium}=await import(process.env.SIGDUEL_PLAYWRIGHT_MODULE??"playwright-core");

test("synthetic still capture and local suggestion in Chromium", {timeout:90000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),"sigduel-browser-"));
  let server,browser;
  try{
    const path=join(dir,"synthetic.webm");
    execFileSync("ffmpeg",["-nostdin","-v","error","-f","lavfi","-i","testsrc2=size=320x568:rate=15","-t","4","-threads","1","-c:v","libvpx","-y",path]);
    const bytes=await readFile(path);
    const source=stripTypeScriptTypes(await readFile(new URL("../src/lib/capture-still-frame.ts",import.meta.url),"utf8"));
    const requests=[];
    server=createServer((req,res)=>{
      requests.push(req.url);
      if(req.url==="/helper.js"){res.setHeader("content-type","text/javascript");res.end(source);}
      else if(req.url==="/"){res.setHeader("content-type","text/html");res.end('<input id="local" type="file"><video id="v" preload="auto" muted></video><script type="module">import * as helper from "/helper.js"; window.helper=helper; document.querySelector("#local").onchange=e=>document.querySelector("#v").src=URL.createObjectURL(e.target.files[0]);</script>');}
      else if(req.url==="/private-test-reel.webm"){res.setHeader("content-type","video/webm");res.setHeader("content-length",bytes.length);res.end(bytes);}
      else {res.statusCode=404;res.end();}
    });
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    browser=await chromium.launch({headless:true,executablePath:process.env.SIGDUEL_CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
    const page=await browser.newPage();
    await page.goto("http://127.0.0.1:"+server.address().port);
    await page.waitForFunction(()=>!!window.helper);
    assert.match(await page.evaluate(async()=>{try{await window.helper.captureStillFrame(document.querySelector("#v"));return "unexpected";}catch(e){return e.message;}}),/finish loading/);
    await page.locator("#local").setInputFiles(path);
    await page.waitForFunction(()=>document.querySelector("#v").readyState>=2);
    const local=await page.evaluate(async()=>{
      const v=document.querySelector("#v");
      const first=await window.helper.captureStillFrame(v);
      const suggested=await window.helper.suggestStillFrame(v);
      const image=await createImageBitmap(suggested.file);
      return {type:first.type,bytes:first.size,suggestType:suggested.file.type,seconds:suggested.seconds,width:image.width,height:image.height,paused:v.paused};
    });
    assert.equal(local.type,"image/jpeg");assert.ok(local.bytes>0&&local.bytes<=5*1024*1024);
    assert.equal(local.suggestType,"image/jpeg");assert.ok(local.seconds>0&&local.seconds<4);
    assert.equal(local.width,320);assert.equal(local.height,568);assert.equal(local.paused,true);
    // A local file selection/capture makes no upload or media request to the test host.
    assert.ok(requests.every(x=>["/","/helper.js","/favicon.ico"].includes(x)),requests.join(","));
    await page.evaluate(()=>{document.querySelector("#v").src="/private-test-reel.webm";});
    await page.waitForFunction(()=>document.querySelector("#v").readyState>=2);
    const remote=await page.evaluate(async()=>{const f=await window.helper.captureStillFrame(document.querySelector("#v"));return {type:f.type,size:f.size};});
    assert.equal(remote.type,"image/jpeg");assert.ok(remote.size>0);
    assert.ok(requests.includes("/private-test-reel.webm"));
  }finally{await browser?.close();if(server)await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}
});
