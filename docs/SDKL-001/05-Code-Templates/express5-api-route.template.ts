// Reference pattern only; actual source artifacts/api-server/src/routes/core-review.ts.
// Do not install the sample unauthenticated/placeholder vote route or return false success.
// Public voting uses existing accountless signed voter-session transaction; owner paths use isStudioOwner.
// Validate via shared @workspace/api-zod, deny by default and return no-store for private data.
import {Router,type Request} from "express";
import {CoreReviewQuerySchema,CoreReviewResponseSchema} from "@workspace/api-zod";
import {analyzeSyntheticTrial,resolveSyntheticTrialReference,TRIAL_CATALOG_VERSION,TRIAL_REFERENCE_ID} from "../lib/smie-core-review";

// Stateless, synthetic-only; use the existing studio owner session, not a public-voter login.
// No database, provider, candidate voting, official result or payment writes.
export function createCoreReviewRouter(isOwner:(req:Request)=>boolean,enabled=()=>process.env.SIGDUEL_CORE_TRIAL_ENABLED==="true"){
 const router=Router();
 router.get("/studio/core-review",(req,res)=>{
  res.set("Cache-Control","no-store");res.vary("Cookie");
  if(!isOwner(req)){res.status(401).json({error:"Owner access required."});return;}
  if(!enabled()){res.status(503).json({error:"C.O.R.E. trial is not activated."});return;}
  const parsed=CoreReviewQuerySchema.safeParse(req.query);
  if(!parsed.success){res.status(400).json({error:"Invalid synthetic review query."});return;}
  const q=parsed.data,reference={referenceId:TRIAL_REFERENCE_ID,sport:"Movement demonstration",moveId:"controlled-arm-raise",catalogVersion:TRIAL_CATALOG_VERSION};
  const options={enabled:true};
  const ref=resolveSyntheticTrialReference(reference,options);
  const evidence=(["A","B"] as const).map(participant=>({...analyzeSyntheticTrial({
   reference,participant,original:q.mode==="original",simulateOcclusion:q.occluded===participant,
  },options),participant}));
  const response=CoreReviewResponseSchema.safeParse({trialOnly:true,officialResultId:null,reference:q.mode==="original"?null:ref,evidence});
  if(!response.success){res.status(503).json({error:"Synthetic review evidence unavailable."});return;}
  res.json(response.data);
 });
 return router;
}
