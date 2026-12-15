import express, { Router, type Request, type Response, type NextFunction } from "express";
import { randomUUID, randomBytes } from "node:crypto";
import { pool } from "@workspace/db";
import { isStudioOwner } from "./studio";
import { stillCardImageFile, saveStillCardImage } from "../lib/studio-object-storage";
import { sanitizeStillImage, MAX_STILL_BYTES } from "../lib/still-image";
import { REQUIRED_UNIQUE_LIKES } from "../lib/three-stage-eligibility";
import { buildChampionshipPreview, ChampionshipPreviewError, type QualifiedStill } from "../lib/championship-preview";
import { voterDigest, issueVoterToken, verifiedVoterId, SESSION_TTL_MS } from "../lib/still-voter-token";

const router=Router();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const columns="c.id, c.display_name AS \"displayName\", c.move_name AS \"moveName\", c.sport, c.division";
const jsonError=(res:Response,status:number,error:string)=>{res.status(status).json({error});};
function gate(_req:Request,res:Response,next:NextFunction) {
  res.set("Cache-Control","no-store");
  if(process.env.SIGDUEL_STILL_VOTING_ENABLED!=="true" || (process.env.SIGDUEL_VOTER_SECRET?.length??0)<32) {
    jsonError(res,503,"Still-card voting is not activated.");return;
  }
  next();
}
router.use(["/still-cards","/stage3","/studio/still-cards"],gate);
function secret():string { return process.env.SIGDUEL_VOTER_SECRET!; }
const VOTER_COOKIE="sigduel_anonymous_voter";
function voter(req:Request):string|null {return verifiedVoterId(secret(),req.cookies?.[VOTER_COOKIE]);}
function bucket(req:Request,scope:string):string {
  return scope+":"+voterDigest(secret(),"ip:"+(req.ip||req.socket.remoteAddress||"unknown"));
}
function jsonOnly(req:Request,res:Response,next:NextFunction){
  if(!req.is("application/json")){jsonError(res,415,"JSON required.");return;} next();
}
function owner(req:Request,res:Response,next:NextFunction){
  if(!isStudioOwner(req)){jsonError(res,401,"Owner access required.");return;}next();
}
function safeId(value:unknown):value is string{return typeof value==="string"&&UUID.test(value);}
function pageOffset(value:unknown):number{const v=typeof value==="string"?Number(value):0;return Number.isSafeInteger(v)&&v>=0&&v<=100000?v:0;}
function cleanText(v:unknown,limit:number):string|null {
  if(typeof v!=="string")return null;const s=v.trim();
  return s.length>0&&s.length<=limit&&!/[\x00-\x1f\x7f]/.test(s)?s:null;
}
// Persistent rate gate across workers. A transaction-scoped advisory lock serializes each bucket.
// Lock order is stable; hourly counts persist even when an upload or like fails.
async function reserveRate(limits:readonly [string,number][]):Promise<boolean> {
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    for(const [name] of [...limits].sort(([a],[b])=>a.localeCompare(b)))await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[name]);
    for(const [name,max] of limits){
      const r=await client.query("SELECT count(*)::int AS n FROM sigduel_voting_rate_events WHERE bucket=$1 AND created_at>now()-interval '1 hour'",[name]);
      if(r.rows[0].n>=max){await client.query("ROLLBACK");return false;}
    }
    for(const [name] of limits)await client.query("INSERT INTO sigduel_voting_rate_events(id,bucket) VALUES($1,$2)",[randomUUID(),name]);
    await client.query("COMMIT");return true;
  }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
function failed(res:Response){jsonError(res,503,"Still-card service is temporarily unavailable.");}

const rawImage=express.raw({type:["image/jpeg","image/png"],limit:MAX_STILL_BYTES});
let activeImages=0;
router.post("/still-cards",rawImage,async(req,res)=>{
  const header=req.get("X-Still-Card-Metadata");
  let metadata:Record<string,unknown>;
  try{if(!header||header.length>4096)throw new Error();metadata=JSON.parse(Buffer.from(header,"base64url").toString("utf8"));if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))throw new Error();}catch{jsonError(res,400,"Invalid card details.");return;}
  const displayName=cleanText(metadata.displayName,50),moveName=cleanText(metadata.moveName,60),sport=cleanText(metadata.sport,50),division=metadata.division;
  if(!displayName||!moveName||!sport||typeof division!=="string"||!["Open","Men's","Women's","Mixed"].includes(division)||metadata.consent!==true){jsonError(res,400,"Card details and rights consent are required.");return;}
  if(!Buffer.isBuffer(req.body)){jsonError(res,415,"Upload a JPEG or PNG image.");return;}
  if(activeImages>=2){jsonError(res,429,"Image processing busy. Try later.");return;}
  activeImages++;
  const id=randomUUID();
  try{
    if(!await reserveRate([[bucket(req,"upload-ip"),5],["upload-global",200]])){jsonError(res,429,"Upload limit reached.");return;}
    let bytes:Buffer;
    try{bytes=await sanitizeStillImage(req.body,String(req.get("Content-Type")).split(";")[0]);}catch{jsonError(res,400,"Image could not be validated. Use a JPEG or PNG up to 5 MB.");return;}
    await saveStillCardImage(id,bytes);
    try{
      await pool.query("INSERT INTO sigduel_still_cards(id,display_name,move_name,sport,division) VALUES($1,$2,$3,$4,$5)",[id,displayName,moveName,sport,division]);
    } catch(e){await stillCardImageFile(id).delete({ignoreNotFound:true}).catch(()=>{});throw e;}
    res.status(201).json({id,status:"pending"});
  }catch{failed(res);}finally{activeImages--;}
});
router.get("/still-cards",async(req,res)=>{
  try{
    const offset=pageOffset(req.query.offset);
    const order=req.query.sort==="likes"?"likes DESC,c.created_at DESC,c.id":"c.created_at DESC,c.id";
    const result=await pool.query(`SELECT ${columns}, count(l.voter_id)::int AS likes FROM sigduel_still_cards c LEFT JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.status='approved' GROUP BY c.id ORDER BY ${order} LIMIT 51 OFFSET $1`,[offset]);
    res.json({cards:result.rows.slice(0,50),hasMore:result.rows.length>50});
  }catch{failed(res);}
});
router.get("/still-cards/:id",async(req,res)=>{
  if(!safeId(req.params.id)){jsonError(res,404,"Card not found.");return;}
  try {
    const row=(await pool.query(`SELECT ${columns},count(l.voter_id)::int AS likes FROM sigduel_still_cards c LEFT JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.id=$1 AND c.status='approved' GROUP BY c.id`,[req.params.id])).rows[0];
    if(!row){jsonError(res,404,"Card not found.");return;}
    res.json(row);
  }catch{failed(res);}
});
async function streamImage(req:Request,res:Response,privateView:boolean){
  if(!safeId(req.params.id)){jsonError(res,404,"Card not found.");return;}
  try {
    const row=(await pool.query("SELECT status FROM sigduel_still_cards WHERE id=$1",[req.params.id])).rows[0];
    if(!row||(!privateView&&row.status!=="approved")){jsonError(res,404,"Card not found.");return;}
    res.type("jpeg");res.set("X-Content-Type-Options","nosniff");
    stillCardImageFile(req.params.id).createReadStream().on("error",()=>{if(!res.headersSent)failed(res);else res.destroy();}).pipe(res);
  }catch{failed(res);}
}
router.get("/still-cards/:id/image",(req,res)=>streamImage(req,res,false));
router.get("/studio/still-cards/:id/image",owner,(req,res)=>streamImage(req,res,true));
router.get("/studio/still-cards",owner,async(req,res)=>{
  try{const offset=pageOffset(req.query.offset);const result=await pool.query(`SELECT ${columns},c.status FROM sigduel_still_cards c ORDER BY c.created_at DESC,c.id LIMIT 51 OFFSET $1`,[offset]);res.json({cards:result.rows.slice(0,50),hasMore:result.rows.length>50});}catch{failed(res);}
});
router.post("/studio/still-cards/:id/review",owner,jsonOnly,async(req,res)=>{
  if(!safeId(req.params.id)||!["approved","rejected"].includes(req.body?.status)){jsonError(res,400,"Invalid review.");return;}
  try{const result=await pool.query("UPDATE sigduel_still_cards SET status=$2,reviewed_at=now() WHERE id=$1 RETURNING id,status",[req.params.id,req.body.status]);if(!result.rowCount){jsonError(res,404,"Card not found.");return;}res.json(result.rows[0]);}catch{failed(res);}
});
router.post("/still-cards/:id/likes",jsonOnly,async(req,res)=>{
  if(!safeId(req.params.id)){jsonError(res,404,"Card not found.");return;}
  const existing=voter(req);
  const voterId=existing??randomBytes(32).toString("hex");
  try {
    const limits:[string,number][]=[["like-voter:"+voterId,200],[bucket(req,"like-ip"),500]];
    if(!existing)limits.push([bucket(req,"new-voter-ip"),30],["new-voter-global",3000]);
    if(!await reserveRate(limits)){jsonError(res,429,"Voting limit reached.");return;}
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      const row=(await client.query("SELECT status FROM sigduel_still_cards WHERE id=$1 FOR UPDATE",[req.params.id])).rows[0];
      if(row?.status!=="approved"){await client.query("ROLLBACK");jsonError(res,404,"Card not found.");return;}
      const result=await client.query("INSERT INTO sigduel_verified_card_likes(card_id,voter_id) VALUES($1,$2) ON CONFLICT(card_id,voter_id) DO NOTHING RETURNING card_id",[req.params.id,voterId]);
      const total=(await client.query("SELECT count(*)::int AS n FROM sigduel_verified_card_likes WHERE card_id=$1",[req.params.id])).rows[0].n;
      await client.query("COMMIT");
      if(!existing)res.cookie(VOTER_COOKIE,issueVoterToken(secret(),voterId),{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/api",maxAge:SESSION_TTL_MS});
      res.json({likes:total,alreadyLiked:!result.rowCount});
    }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
  }catch{failed(res);}
});
// Stage 3 exclusively evaluates qualification. No paid order or matchup table participates.
// Unique anonymous browser identifiers, not verified human identities; final abuse review required.
// Eligible cards are not automatically seated in a bracket.
router.get("/stage3/qualification",async(req,res)=>{
  try{
    const offset=pageOffset(req.query.offset);
    const r=await pool.query(`SELECT ${columns},count(l.voter_id)::int AS likes FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.status='approved' GROUP BY c.id HAVING count(l.voter_id)>=$1 ORDER BY c.sport,c.division,likes DESC,c.id LIMIT 51 OFFSET $2`,[REQUIRED_UNIQUE_LIKES,offset]);
    res.json({threshold:REQUIRED_UNIQUE_LIKES,cards:r.rows.slice(0,50),hasMore:r.rows.length>50});
  }catch{failed(res);}
});
// Separate owner-only, stateless review endpoint. Never records official placement or results.
router.get("/studio/championship-preview",gate,owner,(_req,res)=>{
  if(process.env.SIGDUEL_CHAMPIONSHIP_REVIEW_ENABLED!=="true"){jsonError(res,503,"Championship review is not activated.");return;}
  res.json({reviewOnly:true});
});
router.post("/studio/championship-preview",gate,owner,jsonOnly,async(req,res)=>{
  if(process.env.SIGDUEL_CHAMPIONSHIP_REVIEW_ENABLED!=="true"){jsonError(res,503,"Championship review is not activated.");return;}
  const ids:unknown=req.body?.orderedCardIds;
  const raw:unknown=req.body?.simulatedOutcomes;
  if(!Array.isArray(ids)||![2,4,8,16,32,64].includes(ids.length)||!ids.every(safeId)||new Set(ids).size!==ids.length||
     !raw||typeof raw!=="object"||Array.isArray(raw)||Object.keys(raw).length>63||
     !Object.entries(raw).every(([key,val])=>/^r[1-6]-m[1-9][0-9]?$/.test(key)&&safeId(val))){
    jsonError(res,400,"Invalid review field or simulated outcomes.");return;
  }
  try{
    // Re-read counts and approval status on every request; submitted counts are never trusted.
    const result=await pool.query<QualifiedStill>(`SELECT ${columns},count(l.voter_id)::int AS likes FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.status='approved' AND c.id=ANY($1::text[]) GROUP BY c.id HAVING count(l.voter_id)>=$2`,[ids,REQUIRED_UNIQUE_LIKES]);
    const byId=new Map(result.rows.map(row=>[row.id,row]));
    if(byId.size!==ids.length){jsonError(res,409,"A selected card is no longer approved and threshold-qualified.");return;}
    const ordered=ids.map(id=>byId.get(id)!);
    res.json(buildChampionshipPreview(ordered,raw as Record<string,string>));
  }catch(e){if(e instanceof ChampionshipPreviewError){jsonError(res,400,e.message);return;}failed(res);}
});
export default router;
