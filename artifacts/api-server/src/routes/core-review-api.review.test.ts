import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import {CoreReviewResponseSchema} from "@workspace/api-zod";
import {createCoreReviewRouter} from "./core-review";
test("private core route: deny anonymous, default disabled, validate, synthetic evidence only",{timeout:10000},async()=>{
 let enabled=false;
 const app=express();
 app.use("/api",createCoreReviewRouter(req=>req.get("x-test-owner")==="yes",()=>enabled));
 const server=app.listen(0,"127.0.0.1");
 try{
  await new Promise<void>((resolve,reject)=>{server.once("listening",()=>resolve());server.once("error",reject);});
  const address=server.address();assert.ok(address&&typeof address!=="string");
  const base="http://127.0.0.1:"+address.port+"/api/studio/core-review";
  const query="?mode=recreation&occluded=none&catalogVersion=synthetic-v1";
  const owner={headers:{"x-test-owner":"yes"}};
  const denied=await fetch(base+query);assert.equal(denied.status,401);assert.equal(denied.headers.get("cache-control"),"no-store");
  assert.equal((await fetch(base+query,owner)).status,503);
  enabled=true;
  assert.equal((await fetch(base+query)).status,401);
  assert.equal((await fetch(base+"?mode=bad",owner)).status,400);
  assert.equal((await fetch(base+query+"&participantId=private",owner)).status,400);
  const good=await fetch(base+query,owner);assert.equal(good.status,200);
  const data=CoreReviewResponseSchema.parse(await good.json());
  assert.equal(data.trialOnly,true);assert.equal(data.officialResultId,null);assert.equal(data.evidence.length,2);
  const measured=data.evidence[0];
  assert.ok(measured?.status==="synthetic-observation");assert.equal(measured.peakTimeSeconds,2);
  const heldResponse=await fetch(base+"?mode=recreation&occluded=B&catalogVersion=synthetic-v1",owner);assert.equal(heldResponse.status,200);
  const held=CoreReviewResponseSchema.parse(await heldResponse.json());
  assert.equal(held.evidence[1]?.status,"unavailable");
  const originalResponse=await fetch(base+"?mode=original&occluded=none&catalogVersion=synthetic-v1",owner);assert.equal(originalResponse.status,200);
  const originalRaw:unknown=await originalResponse.json();
  const original=CoreReviewResponseSchema.parse(originalRaw);
  assert.equal(original.reference,null);
  const declared=original.evidence[0];assert.ok(declared?.status==="original-declaration");
  assert.equal("meanDeviationDegrees" in declared,false);
  // Zod strips unknown keys; verify the raw response does not leak comparison fields.
  assert.deepEqual(originalRaw,original);
  assert.equal((await fetch(base+query,{method:"POST",...owner})).status,404);
 }finally{await new Promise<void>((resolve,reject)=>{server.close(e=>e?reject(e):resolve());server.closeAllConnections();});}
});
