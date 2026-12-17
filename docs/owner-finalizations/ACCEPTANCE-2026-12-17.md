# Proposed acceptance backlog — no activation
| ID | Target paths / change requested | Acceptance evidence needed | Status |
|---|---|---|---|
| A01 | routes/still-card-voting.ts, still-voter-token.ts, DB migrations: canonical cards, privacy and abuse policy; no forced login | 999/1000/1001, duplicate, concurrent, void, rejected, cookie reset, independent match ballot, rate limit/shared network cases; independent integrity approval | Open |
| A02 | still-card-voting.ts and still-card-voting schema: approved sport/division enum, contestant dedup/private evidence, pathway and selected Pro ID | Duplicate entrants prevented, same category, selection retained, free direct upload remains eligible | Open; policy needed |
| A03 | championship-preview.ts, judging.ts, review ledger: separate official fixtures/result/archive implementation | 64 distinct contestants, 63 matches, advance exactly one per match; threshold revalidation/appeal, cutoff, sanctioned bye/seeding, no synthetic results; vote totals closed and auditable | Open |
| A04 | creator-motion-generation.ts and motion-output-contract.ts, separate generator interfaces | Server 4–90 s source validation, provenance, exactly four-second 9:16 output and no second charge; approve test tolerance and original-footage provider | Partial |
| A05 | StillCardVoting.tsx/capture-still-frame.ts and generator module | All 12 still camera functions, separate free image entry, rights, frame capture without fake angles, generated output preview | Partial |
| A06 | championship-preview.ts and championship review UI | All 14 camera/event treatments, final card visuals, winner archive with owner-cleared official events only | Partial |
| A07 | All 16 motion /12 still /14 championship camera operations and 12 recognition functions per #005 | Verify each individual source operation using fixtures, no claims of identity recognition without rights/lawful consent | Open |
| A08 | App.tsx and character components/assets | 12 routes and mobile/keyboard/browser journeys; approved Elk Rat/Lil Darrl/music and Pro avatars, mute/reduced motion; owner/staff authorization checked via API | Partial |
| A09 | move-cards schema/routes, #008 catalog | Candidate-only import, unique subject/sport/move IDs, no fixed cap, scalable search, review rights, paired media, auto Pro pathway | Open |
| A10 | merch routes, MoveMerchCollection.tsx, promoter-policy.ts | Approved prices, eight categories, 72 potential designs, free Gold design, bundle-only shoes, sandbox checkout and commission/refund verification | Open |
| A11 | migrations, workflow, deployment, legal drafts | Disposable DB migration sequence, backup/rollback, flags default-off, no-charge full review, legal/media consent, owner release; domain independently verified | Open |

Run all original review-branch unit, PostgreSQL, API and browser CI checks; do not use production services. No actual #009 or later scope. The patch is a proposed documentation and narrow response/test correction, not a substitute for the backlog.
