// Actual Express routes + disposable PostgreSQL, private object storage substituted in the test bundle.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import { pool } from "@workspace/db";
import router from "./still-card-voting";
import {legacyPublicGate} from "../lib/legacy-public-gate";
import {buildChampionshipPreview} from "../lib/championship-preview";

test("anonymous upload, owner moderation, unique likes and Stage 3 threshold on actual API and PostgreSQL",async()=>{
  const database=new URL(process.env.DATABASE_URL??"");
  assert.equal(database.pathname,"/sigduel_review","Use a disposable database only");
  assert.ok(["localhost","127.0.0.1"].includes(database.hostname),"Local CI database only");
  process.env.SIGDUEL_VOTER_SECRET="disposable-integration-test-secret-123456789";
  process.env.SESSION_SECRET="disposable-studio-test-secret";
  process.env.REEL_STUDIO_ADMIN_PASSWORD="disposable-studio-test-password";
  process.env.NODE_ENV="test";
  delete process.env.SIGDUEL_STILL_VOTING_ENABLED;
  delete process.env.SIGDUEL_CHAMPIONSHIP_REVIEW_ENABLED;
  delete process.env.SIGDUEL_CHAMPIONSHIP_RESULTS_REVIEW_ENABLED;
  delete process.env.SIGDUEL_CHAMPIONSHIP_LEDGER_REVIEW_ENABLED;
  delete process.env.SIGDUEL_LEGACY_UPLOAD_REVIEW_ENABLED;
  delete process.env.SIGDUEL_LEGACY_EXHIBITION_REVIEW_ENABLED;
  const app=express();app.use(express.json());app.use(cookieParser());app.use("/api",legacyPublicGate);app.use("/api",router);app.post("/api/move-submissions",(_req,res)=>{res.sendStatus(204);});app.get("/api/showdowns",(_req,res)=>{res.sendStatus(204);});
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
    assert.equal((await post("/move-submissions",{})).status,503);
    assert.equal((await post("/MOVE-SUBMISSIONS",{})).status,503);
    assert.equal((await fetch(base+"/showdowns")).status,503);
    process.env.SIGDUEL_LEGACY_UPLOAD_REVIEW_ENABLED="true";assert.equal((await post("/move-submissions",{})).status,204);delete process.env.SIGDUEL_LEGACY_UPLOAD_REVIEW_ENABLED;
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
      assert.equal((await post("/still-cards/"+id+"/likes",{})).status,409);
      assert.equal((await post("/studio/still-cards/"+id+"/review",{status:"approved"})).status,401);
      assert.equal((await fetch(base+"/studio/still-cards/"+id+"/image")).status,401);
      assert.equal((await post("/studio/still-cards/"+id+"/review",{status:"approved"},ownerCookie)).status,200);
      const published=await fetch(base+"/still-cards/"+id+"/image");
      assert.equal(published.status,200);assert.equal(published.headers.get("content-type"),"image/jpeg");
      assert.equal(Buffer.from(await published.arrayBuffer()).subarray(0,2).toString("hex"),"ffd8");
    }
    const [first,second]=cardIds;
    const uninitialized=await Promise.all([post("/still-cards/"+first+"/likes",{}),post("/still-cards/"+first+"/likes",{})]);
    for(const r of uninitialized){assert.equal(r.status,409);assert.equal(r.headers.get("set-cookie"),null);}
    const session=await post("/still-cards/voter-session",{});assert.equal(session.status,200);
    const header=session.headers.get("set-cookie");assert(header);
    assert.match(header,/HttpOnly/i);assert.match(header,/SameSite=Lax/i);
    const cookie=header.split(";")[0];
    const vote=await post("/still-cards/"+first+"/likes",{likes:999999},cookie);
    assert.equal(vote.status,200);
    assert.deepEqual(await vote.json(),{likes:1,alreadyLiked:false});
    assert.equal(vote.headers.get("set-cookie"),null);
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
    // Stage 3 championship review uses real SQL thresholds, no official result write.
    assert.equal((await fetch(base+"/studio/championship-preview")).status,401);
    assert.equal((await fetch(base+"/studio/championship-preview",{headers:{Cookie:ownerCookie}})).status,503);
    process.env.SIGDUEL_CHAMPIONSHIP_REVIEW_ENABLED="true";
    assert.equal((await fetch(base+"/studio/championship-preview",{headers:{Cookie:ownerCookie}})).status,200);
    const bracketIds=Array.from({length:64},()=>randomUUID());cardIds.push(...bracketIds);
    await pool.query("INSERT INTO sigduel_still_cards(id,display_name,move_name,sport,division,status) SELECT id,'Synthetic championship '||ordinality,'Synthetic move','Review sport','Open','approved' FROM unnest($1::text[]) WITH ORDINALITY AS t(id,ordinality)",[bracketIds]);
    await pool.query("INSERT INTO sigduel_verified_card_likes(card_id,voter_id) SELECT id,'synthetic-bracket-'||n FROM unnest($1::text[]) AS t(id) CROSS JOIN generate_series(1,1000) AS n",[bracketIds]);
    const makePreview=(ids:string[],simulatedOutcomes:Record<string,string>={},auth=true)=>post("/studio/championship-preview",{orderedCardIds:ids,simulatedOutcomes},auth?ownerCookie:undefined);
    assert.equal((await makePreview(bracketIds,{},false)).status,401);
    assert.equal((await makePreview([bracketIds[0],bracketIds[0]])).status,400);
    assert.equal((await makePreview([first,second])).status,409);
    assert.equal((await makePreview([first,bracketIds[0]])).status,400);
    assert.equal((await makePreview(bracketIds,{"r2-m1":bracketIds[0]})).status,400);
    let results:Record<string,string>={};
    let reviewResponse=await makePreview(bracketIds);assert.equal(reviewResponse.status,200,await reviewResponse.clone().text());
    let review=await reviewResponse.json() as ReturnType<typeof buildChampionshipPreview>;
    assert.equal(review.size,64);assert.equal(review.roundCount,6);assert.equal(review.matchCount,63);assert.equal(review.reviewOnly,true);
    assert.equal(review.cards.filter(c=>c.kind==="introduction").length,64);
    for(let round=1;round<=6;round++){
      for(const match of review.matches.filter(m=>m.round===round)){assert(match.leftId&&match.rightId);results[match.id]=match.leftId;}
      reviewResponse=await makePreview(bracketIds,results);assert.equal(reviewResponse.status,200,await reviewResponse.clone().text());
      review=await reviewResponse.json() as ReturnType<typeof buildChampionshipPreview>;
    }
    assert.equal(review.championId,bracketIds[0]);assert.equal(review.cards.filter(c=>c.kind==="permanent-champion").length,1);
    // Saved judging review is separately guarded, versioned and cannot import simulated bracket winners.
    const resultsPath="/studio/championship-results-review";
    assert.equal((await post(resultsPath,{orderedCardIds:bracketIds.slice(0,4)},ownerCookie)).status,503);
    process.env.SIGDUEL_CHAMPIONSHIP_RESULTS_REVIEW_ENABLED="true";
    assert.equal((await post(resultsPath,{orderedCardIds:bracketIds.slice(0,4)})).status,401);
    const created=await post(resultsPath,{orderedCardIds:bracketIds.slice(0,4)},ownerCookie);
    assert.equal(created.status,201,await created.clone().text());
    const record=await created.json() as {id:string;revision:number};
    const path=resultsPath+"/"+record.id+"/score";
    const rubric={execution:20,originality:15,difficulty:10,precision:10,style:10,challenge:15,publicVoting:999};
    const score=(revision:number,matchId:string,action:string,leftVotes:number,rightVotes:number)=>post(path,{revision,matchId,action,left:rubric,right:rubric,leftVotes,rightVotes,reason:"Synthetic review"},ownerCookie);
    assert.equal((await score(0,"r2-m1","clear",60,40)).status,400);
    assert.equal((await score(0,"r1-m1","clear",0,0)).status,400);
    assert.equal((await score(0,"r1-m1","clear",50,50)).status,400);
    const draft=await score(0,"r1-m1","draft",60,40);assert.equal(draft.status,200,await draft.clone().text());
    let result=await draft.json() as {revision:number;scoreRecords:Record<string,{status:string;evaluation:{leftTotal:number;rightTotal:number}}>};
    assert.equal(result.revision,1);assert.equal(result.scoreRecords["r1-m1"].status,"draft");assert.equal(result.scoreRecords["r1-m1"].evaluation.leftTotal,92);assert.equal(result.scoreRecords["r1-m1"].evaluation.rightTotal,88);
    assert.equal((await score(0,"r1-m1","clear",60,40)).status,409);
    assert.equal((await score(1,"r1-m1","clear",60,40)).status,200);
    assert.equal((await score(2,"r1-m1","clear",40,60)).status,400);
    assert.equal((await score(2,"r1-m2","clear",60,40)).status,200);
    const final=await score(3,"r2-m1","clear",60,40);assert.equal(final.status,200,await final.clone().text());
    const finalData=await final.json() as {revision:number;bracket:{championId:string};cards:{kind:string;score:unknown}[]};
    assert.equal(finalData.revision,4);assert.equal(finalData.bracket.championId,bracketIds[0]);assert.ok(finalData.cards.some(c=>c.kind==="permanent-champion"&&c.score));
    const reload=await fetch(base+resultsPath+"/"+record.id,{headers:{Cookie:ownerCookie}});assert.equal(reload.status,200);
    assert.equal((await reload.json() as {revision:number}).revision,4);
    assert.equal((await pool.query("SELECT count(*)::int AS n FROM sigduel_championship_review_history WHERE bracket_id=$1",[record.id])).rows[0].n,5);
    // Authoritative closed matchup ledger in isolated review: one ballot per match/browser; manual counts rejected.
    assert.equal((await post(resultsPath,{orderedCardIds:bracketIds.slice(0,2),voteSource:"ledger"},ownerCookie)).status,503);
    process.env.SIGDUEL_CHAMPIONSHIP_LEDGER_REVIEW_ENABLED="true";
    const ledgerCreated=await post(resultsPath,{orderedCardIds:bracketIds.slice(0,2),voteSource:"ledger"},ownerCookie);assert.equal(ledgerCreated.status,201,await ledgerCreated.clone().text());
    const ledgerId=(await ledgerCreated.json() as {id:string}).id;
    const ledgerPath=resultsPath+"/"+ledgerId+"/ledger/r1-m1",publicPath="/stage3/matchup-review/"+ledgerId+"/r1-m1";
    const ledgerScore=(leftVotes:number,rightVotes:number)=>post(resultsPath+"/"+ledgerId+"/score",{revision:0,matchId:"r1-m1",action:"clear",left:rubric,right:rubric,leftVotes,rightVotes,reason:"Test ledger clearance"},ownerCookie);
    assert.equal((await ledgerScore(0,0)).status,400);
    assert.equal((await post(ledgerPath,{action:"open"})).status,401);
    assert.equal((await post(ledgerPath,{action:"open"},ownerCookie)).status,201);
    assert.equal((await fetch(base+publicPath)).status,200);
    assert.equal((await post(publicPath+"/votes",{choiceId:bracketIds[0]})).status,409);
    const voteLeft=await post(publicPath+"/votes",{choiceId:bracketIds[0]},cookie);assert.equal(voteLeft.status,200);assert.deepEqual(await voteLeft.json(),{reviewOnly:true,alreadyVoted:false,choiceId:bracketIds[0],voided:false});
    const dup=await post(publicPath+"/votes",{choiceId:bracketIds[1]},cookie);assert.equal(dup.status,200);assert.deepEqual(await dup.json(),{reviewOnly:true,alreadyVoted:true,choiceId:bracketIds[0],voided:false});
    const session2=await post("/still-cards/voter-session",{});const cookie2=session2.headers.get("set-cookie")?.split(";")[0];assert(cookie2);
    assert.equal((await post(publicPath+"/votes",{choiceId:bracketIds[1]},cookie2)).status,200);
    const ballots=await fetch(base+ledgerPath+"/ballots",{headers:{Cookie:ownerCookie}});assert.equal(ballots.status,200);
    const rightBallot=(await ballots.json() as {ballots:{id:string;choice_id:string}[]}).ballots.find(v=>v.choice_id===bracketIds[1]);assert(rightBallot);
    assert.equal((await post(ledgerPath+"/void",{ballotId:rightBallot.id,reason:"Synthetic invalid ballot"},ownerCookie)).status,200);
    const closed=await post(ledgerPath,{action:"close"},ownerCookie);assert.equal(closed.status,200);assert.deepEqual([(await closed.clone().json() as {match:{left_count:number}}).match.left_count,(await closed.json() as {match:{right_count:number}}).match.right_count],[1,0]);
    assert.equal((await post(publicPath+"/votes",{choiceId:bracketIds[0]},cookie2)).status,409);
    assert.equal((await ledgerScore(99,0)).status,400);
    const clearedLedger=await ledgerScore(0,0);assert.equal(clearedLedger.status,200,await clearedLedger.clone().text());
    const ledgerResult=await clearedLedger.json() as {bracket:{championId:string};scoreRecords:Record<string,{evaluation:{leftTotal:number;rightTotal:number}}>};
    assert.equal(ledgerResult.bracket.championId,bracketIds[0]);assert.equal(ledgerResult.scoreRecords["r1-m1"].evaluation.leftTotal,100);assert.equal(ledgerResult.scoreRecords["r1-m1"].evaluation.rightTotal,80);
    await pool.query("DELETE FROM sigduel_verified_card_likes WHERE card_id=$1 AND voter_id='synthetic-bracket-1000'",[bracketIds[0]]);
    assert.equal((await makePreview(bracketIds,results)).status,409);
    assert.equal((await fetch(base+resultsPath+"/"+record.id,{headers:{Cookie:ownerCookie}})).status,409);
    const originalLike=(await pool.query("SELECT review_id FROM sigduel_verified_card_likes WHERE card_id=$1 AND voter_id NOT LIKE 'api-review-%' ORDER BY created_at LIMIT 1",[first])).rows[0];assert(originalLike);
    assert.equal((await post("/studio/still-cards/"+first+"/likes/void",{likeId:originalLike.review_id,reason:"Synthetic abuse"})).status,401);
    const voided=await post("/studio/still-cards/"+first+"/likes/void",{likeId:originalLike.review_id,reason:"Synthetic abuse"},ownerCookie);assert.equal(voided.status,200,await voided.clone().text());
    assert.deepEqual(await voided.json(),{likes:999}); // Stage 3 qualification is checked separately below.
    assert.equal((await approvedCards()).some(c=>c.id===first),false);
    const repeat=await post("/still-cards/"+first+"/likes",{},cookie);assert.equal(repeat.status,200);assert.deepEqual(await repeat.json(),{likes:999,alreadyLiked:true});
    assert.equal((await post("/studio/still-cards/"+first+"/review",{status:"rejected"},ownerCookie)).status,200);
    assert.equal((await approvedCards()).some(c=>c.id===first),false);
    assert.equal((await fetch(base+"/still-cards/"+first+"/image")).status,404);
    assert.equal((await post("/still-cards/"+first+"/likes",{},cookie)).status,404);
  }finally{
    await pool.query("DELETE FROM sigduel_championship_review_records");
    await pool.query("DELETE FROM sigduel_still_cards WHERE id=ANY($1::text[])",[cardIds]);
    await pool.query("DELETE FROM sigduel_voting_rate_events");
    await pool.end();await rm(folder,{recursive:true,force:true});
    await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
  }
});
