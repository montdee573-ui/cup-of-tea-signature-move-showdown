# QA and release gates
- Acceptance tests: free submission/voting without payment, separate like and ballot ledgers, 999 vs 1,000 accepted likes, duplicate/revoked votes, wrong-card provenance, 4–90 sec input and exact 4-sec 9:16 motion, sandbox $2 verification/refund/replay, 64 max bracket, valid/invalid transitions, scoring total/technical subtotal, empty/tied votes, protected result review and legacy route default-off. Test failures explicitly.
- Include accessibility, mobile/desktop, error/empty state, consent, media rights, auth boundaries, no real payment or data, and unchanged production flags. Never probe live write endpoints.
- Capture commit, environment, exact commands, result count, CI link and untested paths. CI pass is not production-readiness.
- Release gates require owner authorization, counsel, age/geography, prize funds/value, official rules, fraud/appeals, verified hosting, platform/provider consent and full acceptance. No release via SDKL.
- If unexpected regression or unsafe change occurs, stop, preserve evidence and recommend a targeted review-branch revert; do not roll back main or deploy. Never erase history.

## Owner-supplied reference checklist
- Automated smoke tests must exercise score math, tie-breaks and free-entry paths before any contemplated live logic update; SDKL grants no live deployment permission.
- Feature flags for new UI or animation features, with safe fallback and tested default-off behavior; no changes to production flags.
