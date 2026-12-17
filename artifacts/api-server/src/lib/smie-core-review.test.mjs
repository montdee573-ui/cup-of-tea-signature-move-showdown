import test from "node:test";
import assert from "node:assert/strict";
import {resolveSyntheticTrialReference,analyzeSyntheticTrial,TRIAL_REFERENCE_ID,TRIAL_CATALOG_VERSION} from "./smie-core-review.ts";
const reference={referenceId:TRIAL_REFERENCE_ID,sport:"Movement demonstration",moveId:"controlled-arm-raise",catalogVersion:TRIAL_CATALOG_VERSION};
const enabled={enabled:true};
test("disabled by default, exact synthetic reference identity and version",()=>{
 assert.equal(resolveSyntheticTrialReference(reference),null);
 const r=resolveSyntheticTrialReference(reference,enabled);
 assert.equal(r.trialOnly,true);assert.equal(r.permissionStatus,"synthetic-trial-only");assert.match(r.provenanceHash,/^[a-f0-9]{64}$/);
 for(const patch of [{referenceId:"unknown"},{sport:"Basketball"},{moveId:"unknown"},{catalogVersion:"stale"}])assert.equal(resolveSyntheticTrialReference({...reference,...patch},enabled),null);
 assert.equal(Object.isFrozen(r.angles),true);assert.equal(Object.isFrozen(r),true);
});
test("two known fixture observations match the recovered trial; no official output",()=>{
 const a=analyzeSyntheticTrial({reference,participant:"A"},enabled);
 const b=analyzeSyntheticTrial({reference,participant:"B"},enabled);
 assert.equal(a.status,"synthetic-observation");assert.equal(a.peakDegrees,90);assert.equal(a.peakTimeSeconds,2);assert.equal(a.meanDeviationDegrees,1.33);
 assert.equal(b.peakTimeSeconds,2.5);assert.equal(b.peakDelaySeconds,1);assert.equal(a.humanReviewRequired,true);
 assert.equal(a.officialResultId,null);assert.equal(a.winner,undefined);assert.equal(a.score,undefined);
});
test("abstain on low confidence, unknown participant and invalid reference",()=>{
 assert.equal(analyzeSyntheticTrial({reference,participant:"B",simulateOcclusion:true},enabled).status,"unavailable");
 assert.equal(analyzeSyntheticTrial({reference,participant:"C"},enabled).status,"unavailable");
 assert.equal(analyzeSyntheticTrial({reference:{...reference,catalogVersion:"old"},participant:"A"},enabled).status,"unavailable");
 assert.equal(analyzeSyntheticTrial({reference,participant:"A"}).status,"unavailable");
});
test("original move path omits reference comparison",()=>{
 const a=analyzeSyntheticTrial({reference,participant:"A",original:true},enabled);
 assert.equal(a.status,"original-declaration");assert.equal(a.reference,null);assert.equal(a.meanDeviationDegrees,undefined);
});
