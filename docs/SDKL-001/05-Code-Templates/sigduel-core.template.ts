// SDKL-001 reference template (not an installed runtime module).
// Canonical repository code: artifacts/api-server/src/lib; use a shared lib package only after reviewing dependencies.
// The 80 human points already represent the 80% weight. Do not multiply by 0.8 again.
// An earlier proposed timestamp tie-break/AMOE cannot replace approved rules.
import { publicPoints, validateScoreSheet, scoreTotal, judgeMatch, type ScoreSheet } from "../../../artifacts/api-server/src/lib/championship-judging";
import { evaluateStage, type StageEvidence } from "../../../artifacts/api-server/src/lib/three-stage-eligibility";
export type HumanScore = Omit<ScoreSheet,"publicVoting">;
export type VerifiedClosedMatchup = Readonly<{ leftVotes:number; rightVotes:number }>;
export function verifyFreeShowcaseCandidate(evidence:StageEvidence) {
 // Trusted non-voided, per-card accepted voter IDs only; not legal AMOE or official bracket placement.
 return evaluateStage(evidence).bracketEligible;
}
export function evaluateReviewMatch(left:HumanScore,right:HumanScore,votes:VerifiedClosedMatchup) {
 // publicPoints rejects zero votes; caller must hold, not award zero or invent a winner.
 const [leftPublic,rightPublic]=publicPoints(votes.leftVotes,votes.rightVotes);
 const l=validateScoreSheet({...left,publicVoting:leftPublic});
 const r=validateScoreSheet({...right,publicVoting:rightPublic});
 return {reviewOnly:true as const,leftTotal:scoreTotal(l),rightTotal:scoreTotal(r),
   comparison:judgeMatch(l,r,{technical:"difficulty-precision-challenge",publicVoting:"proportional"})};
}
// Actual winner requires human review, legal/eligibility gates and separate release. No timestamp tie-break.
