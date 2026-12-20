import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {runBackendSuites} from "./backend-test-runner.mjs";
import {createServer,request} from "node:http";
test("runner preserves success and fails on assertion, timeout; subsequent suite executes",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"sigduel-gate-"));
 try {
  const paths=["pass","fail","hang","after"].map(x=>join(dir,x+".cjs"));
  const seen=join(dir,"seen");
  const contents=["require('node:test')('ok',()=>{});","require('node:test')('failed',()=>{throw Error('expected')});","setInterval(()=>{},1000);","require('node:fs').writeFileSync("+JSON.stringify(seen)+",'seen'); require('node:test')('after',()=>{});"];
  await Promise.all(paths.map((p,i)=>writeFile(p,contents[i])));
  assert.equal(runBackendSuites([paths[0]],2000),0);
  assert.equal(runBackendSuites(paths,500),1);
  assert.equal(await import("node:fs/promises").then(m=>m.readFile(seen,"utf8")),"seen");
 }finally{await rm(dir,{recursive:true,force:true});}
});
test("closeAllConnections after close releases a held HTTP request",async()=>{
 const server=createServer((_req,res)=>{res.writeHead(200);res.write("held")});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const req=request("http://127.0.0.1:"+server.address().port, res=>res.on("error",()=>{}));
 req.on("error",()=>{});req.end();
 await new Promise(r=>req.once("response",r));
 await new Promise((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});
 assert.equal(server.listening,false);
});
