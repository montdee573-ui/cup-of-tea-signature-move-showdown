# QM-001 — separate review-only candidate classification
Owner-approved development requirements from December 17 QM-001, not legal authorization.
Base e25bbd885657334374ad93b6ce1d80ced86ead59; review-only source and test change in three-stage-eligibility.ts and its existing review test.
- Existing evaluateStage API and free threshold behavior unchanged.
- New helper returns separate freeShowcaseCandidate and proposedShowdownCandidate, requiring exact $2 verified nonrefunded purchase, linked motion and still, four-second motion, approved still and 1,000 independent accepted IDs. Returns officialPlacementAuthorized:false always.
- Source video, rights, geography, age, fraud, category/capacity, approval, payment dispute and official placement are not implemented by this helper; no route calls it. No live payments or paid eligibility enabled. Database IDs must be trusted records, not request inputs.
- Test: Node v24.24.0 `node --experimental-strip-types --test sdk-template-tests/*.review.test.mjs` on exact local source copies: 12/12 passed (5 bracket/judging, 7 eligibility including three new tests). Full repo typecheck, API/PostgreSQL, UI, CI and deployment not run in this iteration.
- Next: review full QM acceptance matrix and counsel; keep free route intact. No funds, deployment, official results or production edits.
