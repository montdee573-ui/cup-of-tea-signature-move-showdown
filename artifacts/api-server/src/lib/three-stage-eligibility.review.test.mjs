import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateStage } from "./three-stage-eligibility.ts";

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
