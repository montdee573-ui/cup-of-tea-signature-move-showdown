import type { Request,Response,NextFunction } from "express";
// Mount before legacy routers. Separate default-off release gates; owner routes unaffected.
export function legacyPublicGate(req:Request,res:Response,next:NextFunction){
 const path=req.path;
 const upload=/^\/move-submissions(?:\/|$)/i.test(path);
 const showdown=/^\/showdowns(?:\/|$)/i.test(path);
 const community=/^\/community-cards(?:\/|$)/i.test(path);
 if((upload&&process.env.SIGDUEL_LEGACY_UPLOAD_REVIEW_ENABLED!=="true")||
    ((showdown||community)&&process.env.SIGDUEL_LEGACY_EXHIBITION_REVIEW_ENABLED!=="true")){
  res.set("Cache-Control","no-store");res.status(503).json({error:"Legacy public route is not activated for review."});return;
 }
 next();
}
