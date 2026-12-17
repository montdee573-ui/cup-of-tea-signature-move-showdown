import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateStage, evaluateProposedShowdownQualification } from "./three-stage-eligibility.ts";

const ids = (n) => Array.from({length: n}, (_, i) => "verified-" + i);
const base = {
  paymentVerified: false, paymentRefunded: false, motionCardId: null,
  motionDurationSeconds: null, stillCardId: "uploaded-still",
  stillSourceMotionCardId: null, approvedForPublicDisplay: true,
  verifiedVoterIds: [],
};
test("free uploaded approved card reaches Stage 3 at exactly 1000 verified card likes", () => {
  assert.equal(evaluateStage({...base, verifiedVoterIds: ids(999)}).bracketEligible, false);
  assert.equal(evaluateStage({...base, verifiedVoterIds: ids(1000)}).bracketEligible, true);
});
test("duplicate and blank IDs do not count", () => {
  const r = evaluateStage({...base, verifiedVoterIds: [...ids(999), "verified-0", " "]});
  assert.equal(r.uniqueLikes, 999);
  assert.equal(r.bracketEligible, false);
});
test("unapproved or missing still card cannot qualify", () => {
  assert.equal(evaluateStage({...base, approvedForPublicDisplay:false, verifiedVoterIds: ids(1000)}).bracketEligible,false);
  assert.equal(evaluateStage({...base, stillCardId:null, verifiedVoterIds: ids(1000)}).bracketEligible,false);
});
test("optional motion payment/refund does not remove free still eligibility", () => {
  assert.equal(evaluateStage({...base, paymentVerified:true, paymentRefunded:true, verifiedVoterIds:ids(1000)}).bracketEligible,true);
});

const paid = {...base, motionCardId:"motion", motionDurationSeconds:4, stillSourceMotionCardId:"motion", paymentVerified:true, paymentRefunded:false, paymentPriceCents:200, paymentMotionCardId:"motion", verifiedVoterIds:ids(1000)};
test("proposed paid candidate is separate from retained free showcase, and cannot authorize placement",()=>{
  const free=evaluateProposedShowdownQualification({...base,paymentPriceCents:null,paymentMotionCardId:null,verifiedVoterIds:ids(1000)});
  assert.deepEqual(free,{reviewOnly:true,freeShowcaseCandidate:true,proposedShowdownCandidate:false,uniqueLikes:1000,officialPlacementAuthorized:false});
  const r=evaluateProposedShowdownQualification(paid);
  assert.equal(r.freeShowcaseCandidate,true);assert.equal(r.proposedShowdownCandidate,true);assert.equal(r.officialPlacementAuthorized,false);
});
test("proposed paid candidate rejects wrong price, unverified/refunded payment, wrong provenance and motion duration",()=>{
  for(const alteration of [{paymentPriceCents:199},{paymentVerified:false},{paymentRefunded:true},{stillSourceMotionCardId:"other"},{paymentMotionCardId:"other"},{motionDurationSeconds:3},{motionCardId:null}]){
    const r=evaluateProposedShowdownQualification({...paid,...alteration});assert.equal(r.proposedShowdownCandidate,false);assert.equal(r.freeShowcaseCandidate,true);
  }
});
test("both paths reject insufficient unique likes or unapproved stills",()=>{
  for(const alteration of [{verifiedVoterIds:[...ids(999),"verified-0"]},{approvedForPublicDisplay:false},{stillCardId:null}]){
    const r=evaluateProposedShowdownQualification({...paid,...alteration});assert.equal(r.freeShowcaseCandidate,false);assert.equal(r.proposedShowdownCandidate,false);assert.equal(r.officialPlacementAuthorized,false);
  }
});
