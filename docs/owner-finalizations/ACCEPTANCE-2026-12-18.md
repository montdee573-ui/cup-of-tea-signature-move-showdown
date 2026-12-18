# Acceptance checklist — proposed, all boxes unchecked
Base 3cfdcb6dd3e43eaf0e4b96e77a55ca40809a4f52. Owner Dee Mont; Head of Projects Cee Mont. This new checklist supplements, does not edit or certify Issue #4 human checklist. Use synthetic data only; no real purchases or provider spend.

| Gate | Target | Required review evidence |
|---|---|---|
| P0 integrity | routes/still-card-voting.ts, still-voter-token.ts, schema | 999/1000/1001, repeated same browser, cross-device/reset, concurrent requests, void/rejection, privacy-safe appeal; distinguish humans from browser IDs. |
| P0 entrants | championship-preview.ts, schema/still-card-voting.ts | canonical private entrant/category/pathway identity; two cards by same contestant rejected for same bracket; 64 unique entrants, 6 rounds, 63 matches; recheck at lock. Owner approve cutoff/seed/bye/overflow/appeal rules first. |
| P0 ballot/judging | still-card-voting.ts, championship-judging.ts, ChampionshipVoteReview.tsx, ChampionshipResultsReview.tsx | isolate per-card likes from matchup votes; no purchase weighting; closed ledger and audit, valid share 20, zero ballots hold, ties follow approved sequence, cleared result published only after authorization. |
| P1 motion | creator-motion-generation.ts, motion-output-contract.ts | rights-cleared 4–90 sec input, exact four seconds 9:16 output, 16 camera operations, delivery, mock $2 optional orders and refunds. |
| P1 still | StillCardVoting.tsx, frame helper | free direct entry, extracted frame, consent/moderation; 12 camera ops and no false recognition. |
| P1 championship | championship-preview.ts, ChampionshipReview.tsx | 14 operations, event-linked separate rendered card outputs; verified result lineage and permanent archive. |
| P1 navigation | App.tsx, browser review test | 12 destinations, 10 roles, 375px/touch/keyboard, accessible status, protected staff direct URLs, free voter access. |
| P1 character/reference | RhythmReview, design review and Pro catalog | original master asset provenance, music timing, Elk Rat silent scream, Lil Darrl host/announcements, Pro realistic motions/animated stills, rights-cleared #008 indexed retrieval; no invented #009 features. |
| P0 release | workflow, legal notices and release checklist | run pinned CI after patch, resolve main build separately, complete backend tests on design/core independently, staging domain/API test, owner and counsel approval, no deployment or spending. |

Owner decisions not inferred: meaningful verified-voter standard, private unique contestant identifier, approved category/pathway taxonomy, bracket seeding/bye/revocation/dispute rules, future prizes and design rubric, conditional QM-001 vs legacy free championship, #009/#009A confirmation. All remain open for this review.
