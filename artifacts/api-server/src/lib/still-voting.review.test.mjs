import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { issueVoterToken, verifiedVoterId, voterDigest, SESSION_TTL_MS } from "./still-voter-token.ts";
import { sanitizeStillImage, MAX_STILL_BYTES } from "./still-image.ts";
import { evaluateStage } from "./three-stage-eligibility.ts";
const secret="review-only-test-secret-never-use-in-production";
const id="a".repeat(64), now=1797350000000;
test("anonymous signed token validates and remains stable across requests",()=>{
 const token=issueVoterToken(secret,id,now);
 assert.equal(verifiedVoterId(secret,token,now+1000),id);
 assert.equal(verifiedVoterId(secret,token,now+2000),id);
});
test("malformed, forged, expired, and different-secret token rejected",()=>{
 const token=issueVoterToken(secret,id,now);
 assert.equal(verifiedVoterId(secret,token.replace(/^a/,"b"),now),null);
 assert.equal(verifiedVoterId("wrong-secret",token,now),null);
 assert.equal(verifiedVoterId(secret,token,now+SESSION_TTL_MS),null);
 assert.equal(verifiedVoterId(secret,"cookie-not-signed",now),null);
 assert.equal(verifiedVoterId(secret,undefined,now),null);
});
test("hashed IP rate buckets cannot disclose raw IP",()=>{
 const hash=voterDigest(secret,"ip:192.0.2.1");
 assert.match(hash,/^[a-f0-9]{64}$/);
 assert.equal(hash.includes("192.0.2.1"),false);
});
test("approved free upload qualifies at exactly 1,000 independent identifiers",()=>{
 const base={paymentVerified:false,paymentRefunded:false,motionCardId:null,motionDurationSeconds:null,stillCardId:"uploaded",stillSourceMotionCardId:null,approvedForPublicDisplay:true};
 const ids=Array.from({length:1000},(_,i)=>"verified-"+i);
 assert.equal(evaluateStage({...base,verifiedVoterIds:ids.slice(0,999)}).bracketEligible,false);
 assert.equal(evaluateStage({...base,verifiedVoterIds:ids}).bracketEligible,true);
 assert.equal(evaluateStage({...base,verifiedVoterIds:[...ids.slice(0,999),ids[0]]}).bracketEligible,false);
 assert.equal(evaluateStage({...base,approvedForPublicDisplay:false,verifiedVoterIds:ids}).bracketEligible,false);
});
test("sanitizer decodes and re-encodes real image",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"still-review-"));
 try{
   const image=join(dir,"fixture.png");
   execFileSync("ffmpeg",["-v","error","-f","lavfi","-i","color=c=blue:s=32x32","-frames:v","1","-threads","1",image]);
   const out=await sanitizeStillImage(await readFile(image),"image/png");
   assert.equal(out.subarray(0,2).toString("hex"),"ffd8");
   assert.ok(out.length<MAX_STILL_BYTES);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test("sanitizer rejects disguised, unsupported and oversized payloads",async()=>{
 await assert.rejects(sanitizeStillImage(Buffer.from("<svg><script>bad</script></svg>"),"image/png"));
 await assert.rejects(sanitizeStillImage(Buffer.alloc(MAX_STILL_BYTES+1),"image/jpeg"));
 await assert.rejects(sanitizeStillImage(Buffer.from("89504e470d0a1a0a00000000","hex"),"image/jpeg"));
});
