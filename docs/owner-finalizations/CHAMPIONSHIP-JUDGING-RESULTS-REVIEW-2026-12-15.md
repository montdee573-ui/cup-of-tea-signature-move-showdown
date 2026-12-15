# Championship judging and saved result clearance — review increment
Dec 15, 2026. Owner-approved finalization #003 (Dec 13) preserved verbatim in source-material. The owner explicitly approved both previously open scoring formulas Dec 15: proportional 20 public vote points from each particular matchup, and technical tie-break (difficulty + precision + challenge/declared move) = 35. No approval of #009.

| Criterion | Max |
|---|---:|
| Execution | 20 |
| Originality | 15 |
| Difficulty | 10 |
| Precision/control | 10 |
| Style/presentation | 10 |
| Challenge/declared move | 15 |
| Public voting | 20 |
| Total | 100 |

Public voting = 20 × candidate's valid matchup vote count / total accepted matchup votes; other candidate receives the complement. Round to hundredths, with complementary allocation to maintain 20 total. No-vote result is held, not assigned fictional points (implementation decisions, confirm before release). Independent 1,000 card likes support Stage 3 qualification only. They never enter the championship score. C.O.R.E. assistive only. Classifications and tie order exactly as #003; fractional range thresholds use lower bounds. Winner determined by total, execution, 35-point technical sum, public vote, then additional showdown (tie blocks clearance). No prize promise.

## Delivered: private persistent judging review
- Separate owner-only /owner/championship-results-review and link from selected bracket. GET/POST /api/studio/championship-results-review, GET /:id, POST /:id/score; require existing still-voting and championship review gates plus SIGDUEL_CHAMPIONSHIP_RESULTS_REVIEW_ENABLED=true and authenticated owner. No settings changed.
- New additive review-only SQL migration and schema: bracket records, ordered qualifying IDs, frozen rule configuration, trial score records, revision, timestamps and append-only create/draft/clear history. Only staging/disposable DB migration authorized; no live DB change.
- Bracket field created fresh from selected IDs, never imports stateless simulated winners. Current database approval and per-card threshold rechecked each operation. Hold records if any card ceases to qualify. Identical category/division and duplicate card IDs rejected; deduplicated human entrants still need verified process.
- Trial judge scores validated against caps; public points derived on server from **trial owner-entered matchup totals**, not client-supplied public points and not 1,000 likes. No public official matchup vote ledger connected yet. No authentic public votes claimed. Zero total votes or unresolved ties block clearance.
- Draft records do not advance. Explicit owner review clear, reason and current revision required. Stale revision, premature result and overwrite of cleared score rejected. Transaction records audit history and advances only cleared scores. Final winner/advancement/permanent champion card preview includes recorded scores, classifications and original still images. Persistence across reload, no public release of results. No official bracket result imported or emailed.
- Future official results must use actual approved bracket contestant identity/season/category, authoritative closed matchup vote records, validated judge identity and submission/clearance/correction workflow, final seeding/tie and published rules, separately approved public display and rights. Existing legacy exhibition results and emails do not count. Review records must never be promoted as official.

## Verification
Previous Stage 3 preview CI 49644029305 on 4a14316: SUCCESS. Local three scoring tests passed for all caps/classifications, proportional rounding, zero-votes block, total/execution/technical/public vote and unresolved tie order. New CI integration exercises separate flag, owner security, database qualification, draft/clear, server recomputation of client-supplied public points, revision conflicts, no overwrite, four-card progression and saved scored champion card, audit entries, reload and stale eligibility. Latest CI pending. Whole application browser journey, authentic official vote ledger, correction/appeal workflow, scorecard/art/character acceptance, legal release and live services remain pending. 
