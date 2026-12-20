import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,stat} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
import {chromium} from "playwright-core";
const root=resolve("dist/public");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"};
test("private core page denies anonymous; synthetic evidence, original and occlusion",{timeout:90000},async()=>{
 let browser,server;let owner=false;let enabled=true;
 try{
 server=createServer(async(req,res)=>{
  const u=new URL(req.url,"http://localhost");
  if(u.pathname==="/api/studio/core-review"){
   const mode=u.searchParams.get("mode"),occluded=u.searchParams.get("occluded");
   const fixture=(participant)=>occluded===participant?{participant,trialOnly:true,officialResultId:null,status:"unavailable",reason:"Insufficient fixture confidence; human review needed."}:{participant,trialOnly:true,officialResultId:null,status:mode==="original"?"original-declaration":"synthetic-observation",peakDegrees:90,peakTimeSeconds:participant==="A"?2:2.5,confidence:.96,confidenceSource:"assigned fixture metadata",humanReviewRequired:true,...(mode==="original"?{reference:null}:{referenceId:"DEMO-REF-001",referenceVersion:"synthetic-v1",provenanceHash:"test",meanDeviationDegrees:1.33,peakDelaySeconds:0})};
   res.writeHead(owner?(enabled?200:503):401,{"content-type":"application/json","cache-control":"no-store"});
   res.end(JSON.stringify(owner&&enabled?{trialOnly:true,officialResultId:null,reference:mode==="original"?null:{referenceId:"DEMO-REF-001",version:"synthetic-v1",moveLabel:"Controlled arm raise",category:"Movement demonstration",source:"synthetic fixture",permissionStatus:"synthetic-trial-only",reviewStatus:"approved-for-demo",provenanceHash:"test"},evidence:[fixture("A"),fixture("B")]}:{error:"Unavailable"}));return;
  }
  if(u.pathname.startsWith("/api/")){res.writeHead(503,{"content-type":"application/json"});res.end("{}");return;}
  try{const file=resolve(root,"."+decodeURIComponent(u.pathname));if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
   let selected=file;if(!extname(file)||!(await stat(file).catch(()=>null))?.isFile()){if(extname(file)){res.writeHead(404);res.end();return;}selected=resolve(root,"index.html");}
   res.writeHead(200,{"content-type":mime[extname(selected)]??"application/octet-stream"});res.end(await readFile(selected));
  }catch{res.end();}
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.SIGDUEL_CHROMIUM_PATH||process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 const page=await browser.newPage();await page.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
 await page.goto(base+"/owner/core-review");await page.getByRole("alert").filter({hasText:"Owner access required"}).waitFor();assert.equal(await page.getByText("Fixture A",{exact:true}).count(),0);
 owner=true;enabled=false;await page.reload();await page.getByRole("alert").filter({hasText:"trial is not activated"}).waitFor();
 enabled=true;await page.reload();await page.getByRole("heading",{name:"Fixture A"}).waitFor();await page.getByLabel("Simulated occlusion").selectOption("B");await page.getByText("Insufficient fixture confidence; human review needed.").waitFor();
 await page.getByLabel("Move pathway").selectOption("original");await page.getByText("Original declaration: no reference comparison.").waitFor();assert.equal(await page.getByText("Mean reference deviation").count(),0);
 owner=false;await page.reload();await page.getByRole("alert").filter({hasText:"Owner access required"}).waitFor();assert.equal(await page.getByRole("heading",{name:"Fixture A"}).count(),0);
 }finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
});
