// Actual Express routes + disposable PostgreSQL, private object storage substituted in the test bundle.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "@workspace/db";
import router from "./still-card-voting";

test("anonymous upload, owner moderation, unique likes and Stage 3 threshold on actual API and PostgreSQL",async()=>{
  const database=new URL(process.env.DATABASE_URL??"");
  assert.equal(database.pathname,"/sigduel_review","Use a disposable database only");
  assert.ok(["localhost","127.0.0.1"].includes(database.hostname),"Local CI database only");
  process.env.SIGDUEL_VOTER_SECRET="disposable-integration-test-secret-123456789";
  process.env.SESSION_SECRET="disposable-studio-test-secret";
  process.env.REEL_STUDIO_ADMIN_PASSWORD="disposable-studio-test-password";
  process.env.NODE_ENV="test";
  delete process.env.SIGDUEL_STILL_VOTING_ENABLED;
  const app=express();app.use(express.json());app.use(cookieParser());app.use("/api",router);
  const server=app.listen(0,"127.0.0.1");
  await new Promise<void>(resolve=>{server.once("listening",resolve);});
  const address=server.address();assert(address&&typeof address!=="string");
  const base="http://127.0.0.1:"+address.port+"/api";
  const folder=await mkdtemp(join(tmpdir(),"sigduel-api-test-"));
  const cardIds:string[]=[];
  const ownerPayload=Buffer.from(JSON.stringify({role:"owner",exp:Date.now()+60000})).toString("base64url");
  const ownerSignature=createHmac("sha256",process.env.SESSION_SECRET+":"+process.env.REEL_STUDIO_ADMIN_PASSWORD).update(ownerPayload).digest("base64url");
  const ownerCookie="reel_studio_owner="+ownerPayload+"."+ownerSignature;
  const post=(path:string,body:unknown,cookie?:string)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  async function approvedCards(){const r=await fetch(base+"/stage3/qualification");assert.equal(r.status,200);return (await r.json() as {cards:{id:string;likes:number}[]}).cards;}
  try{
    assert.equal((await fetch(base+"/still-cards")).status,503);
    process.env.SIGDUEL_STILL_VOTING_ENABLED="true";
    const image=join(folder,"fixture.png");
    execFileSync("ffmpeg",["-v","error","-f","lavfi","-i","color=c=blue:s=32x32","-frames:v","1","-threads","1",image]);
    const imageBytes=new Uint8Array(await readFile(image));
    const details={displayName:"Review test",moveName:"Spin",sport:"Basketball",division:"Open",consent:true};
    async function upload(consent:boolean){
      return fetch(base+"/still-cards",{method:"POST",headers:{"Content-Type":"image/png","X-Still-Card-Metadata":Buffer.from(JSON.stringify({...details,consent})).toString("base64url")},body:imageBytes});
    }
    assert.equal((await upload(false)).status,400);
    for(let i=0;i<2;i++){
      const uploadResponse=await upload(true);assert.equal(uploadResponse.status,201,await uploadResponse.clone().text());
      const {id,status}=await uploadResponse.json() as {id:string;status:string};assert.equal(status,"pending");cardIds.push(id);
      assert.equal((await fetch(base+"/still-cards/"+id)).status,404);
      assert.equal((await fetch(base+"/still-cards/"+id+"/image")).status,404);
      assert.equal((await post("/still-cards/"+id+"/likes",{})).status,404);
      assert.equal((await post("/studio/still-cards/"+id+"/review",{status:"approved"})).status,401);
      assert.equal((await fetch(base+"/studio/still-cards/"+id+"/image")).status,401);
      assert.equal((await post("/studio/still-cards/"+id+"/review",{status:"approved"},ownerCookie)).status,200);
      const published=await fetch(base+"/still-cards/"+id+"/image");
      assert.equal(published.status,200);assert.equal(published.headers.get("content-type"),"image/jpeg");
      assert.equal(Buffer.from(await published.arrayBuffer()).subarray(0,2).toString("hex"),"ffd8");
    }
    const [first,second]=cardIds;
    const vote=await post("/still-cards/"+first+"/likes",{likes:999999});
    assert.equal(vote.status,200);
    assert.deepEqual(await vote.json(),{likes:1,alreadyLiked:false});
    const header=vote.headers.get("set-cookie");assert(header);
    assert.match(header,/HttpOnly/i);assert.match(header,/SameSite=Lax/i);
    const cookie=header.split(";")[0];
    const duplicates=await Promise.all([post("/still-cards/"+first+"/likes",{},cookie),post("/still-cards/"+first+"/likes",{},cookie)]);
    for(const response of duplicates){assert.equal(response.status,200);assert.deepEqual(await response.json(),{likes:1,alreadyLiked:true});}
    const other=await post("/still-cards/"+second+"/likes",{},cookie);
    assert.equal(other.status,200);assert.deepEqual(await other.json(),{likes:1,alreadyLiked:false});
    // Seed synthetic distinct IDs only in disposable DB, then confirm the API alone calculates threshold.
    await pool.query("INSERT INTO sigduel_verified_card_likes(card_id,voter_id) SELECT $1,'api-review-'||n FROM generate_series(1,998) AS n",[first]);
    assert.equal((await approvedCards()).some(c=>c.id===first),false);
    await pool.query("INSERT INTO sigduel_verified_card_likes(card_id,voter_id) VALUES($1,'api-review-999')",[first]);
    assert.equal((await approvedCards()).find(c=>c.id===first)?.likes,1000);
    assert.equal((await approvedCards()).some(c=>c.id===second),false);
    assert.equal((await post("/studio/still-cards/"+first+"/review",{status:"rejected"},ownerCookie)).status,200);
    assert.equal((await approvedCards()).some(c=>c.id===first),false);
    assert.equal((await fetch(base+"/still-cards/"+first+"/image")).status,404);
    assert.equal((await post("/still-cards/"+first+"/likes",{},cookie)).status,404);
  }finally{
    for(const id of cardIds)await pool.query("DELETE FROM sigduel_still_cards WHERE id=$1",[id]);
    await pool.query("DELETE FROM sigduel_voting_rate_events");
    await pool.end();await rm(folder,{recursive:true,force:true});
    await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
  }
});
