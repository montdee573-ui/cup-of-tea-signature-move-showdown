# Release gates — NO GO for official public contest and payments
As of December 15, 2026; this is a documentation and inspection increment only.

| Gate | Current evidence | Required action before release |
|---|---|---|
| Archived specifications #001–008 | 117 source files; current specification and manifest present | Owner final review; recover original art separately, #009 excluded |
| New still upload/likes/qualification | Default-off route gate requires SIGDUEL_STILL_VOTING_ENABLED=true and adequate server secret; CI 49640806301 passed on 750b562 | Verify actual deployment flags and route protections; staging only, synthetic data |
| Legacy collection | move-submissions POST, creator-cards checkout paths, showdowns POST/votes, community-card archive and promoter routes exist outside new still-card gate | Inventory every public read/write, prevent collection/checkout bypass, verify public landing site separately |
| Consent | Current upload requires consent=true and rights wording; no full versioned permission/guardian or withdrawal workflow verified | Implement versioned evidence, permitted scope, secure retention and age handling |
| Privacy | Data map drafted from route inspection | Verify real data collection/vendor inventory, retention and deletion; working contact |
| Youth | No approved technical age/guardian/COPPA flow verified | Keep youth data/recruitment disabled; obtain review, test controls |
| Vote integrity | Browser identifier duplicate controls; 999/1000 integration verified in CI | Review actual abuse controls and fairness, accepted-like corrections, prevent cross-contest mixing; no claims of unique human counts |
| Brackets and judging | Approved specs, no complete live flow acceptance | 64-entry bracket, exact scoring and normalized vote formula, seeding/ties/appeals and real UI integration |
| Media rights and safety | Original assets preserved; 15 source merchandise PNGs missing from branch | Rights clearance, asset recovery, safety moderation, report/removal and withdrawal tests |
| Payments | No live activation authorized, promo flags exist, Whop paths exist | Confirm actual settings, review live endpoints, sandbox provider testing, business/bank/legal readiness |
| Final release | No public deployment verified | Owner and legal review, staging/browser test, documented decisions, explicit deployment approval |

## Approval checklist
- [ ] Operator name, legal address and contact approved.
- [ ] Age, geography, schedule, prizes (if any), eligibility, seeding and appeal rules approved.
- [ ] Media/guardian/privacy policies and consent flows reviewed; no underage data before applicable safeguards.
- [ ] All public endpoints blocked or independently cleared; deployment evidence captured.
- [ ] Private synthetic tests pass; no production data or secrets in GitHub.
- [ ] Business/payment preparation complete before separate transaction release.
- [ ] Owner approval + appropriate legal review + tested deployment approval recorded.

Do not merge or deploy as a side effect of documentation approval. Do not change code flags in production or run live transactions from this checklist.
