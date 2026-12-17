# SIGDUEL-009A — C.O.R.E. Show Trial & Championship Intelligence Integration
**Owner:** Dee Mont • **Head of Projects:** Cee Mont • **Date:** December 17, 2026

**Decision:** owner approved development of the twelve-function #009A proposal and two-contestant demonstration in this conversation. Approval is for the trial and development specification, not official judging automation, deployment, spending, data collection, or the original #009 S.M.I.E. scope. Existing #001–008 approvals remain intact. #009 is still pending separate approval. No GitHub changes made.

## 1. Objective and boundary
C.O.R.E. is an on-show technical analyst that supplies observable evidence to human judges; it is not a judge, medical evaluator, identity verification service, automatic disqualification engine or winner selector. S.M.I.E. is the proposed reference discovery/catalog service. A trial-only read adapter uses synthetic approved-for-demo references, not live discovery or external media. Live S.M.I.E. functionality requires separate #009 authorization. Preserve approved SigDuel artwork, characters, theme, music, prices, stages, pathways and navigation.

## 2. Twelve functions
| ID | Development requirement | Demonstration / future acceptance |
|---|---|---|
| CORE-01 | Signature-move recognition | Match supplied reference and pose sequence; demo uses declared synthetic move, not learned recognition; production must abstain on unknown/out-of-distribution moves and validate against labeled footage. |
| CORE-02 | Body-position analysis | Compare observable joint locations/angles, phase and confidence, not anatomy or health; demo draws known 2D keyframes; production verifies camera calibration, occlusion and coordinate normalization. |
| CORE-03 | Timing and rhythm | Compare time-to-peak and sequence duration; replay marks; production test frame rates, synchronization and variable tempo. |
| CORE-04 | Technical difficulty assessment | Show evidence checklist, not automatic points; expert-approved sport-specific scale; validate across categories and abilities. |
| CORE-05 | Reference-card comparison | Versioned reference ID and permission, same sport/division-compatible challenge; original move path uses declared criteria, no forced imitation. |
| CORE-06 | Precision and control | Report coordinate deviation and confidence only for reliable visible phases; no scoring from missing data; compare multiple camera angles. |
| CORE-07 | Original-move evaluation assistance | Record original declaration/evidence; human judge assesses execution and challenge, no athlete reference required, no claim of universal originality. |
| CORE-08 | Slow-motion replay assistance | Play/pause, scrub, step and 0.5x speed; preserve native footage and evidence timecodes; demo synthetic frames. |
| CORE-09 | Judging recommendations | Provide prompts/evidence for six judge criteria; no numerical AI award unless independently validated and separately authorized. Human judge enters every score. |
| CORE-10 | Championship performance records | Export explicitly marked trial evidence and human scoring record; production append-only audit, versioned inputs, owner clearance, retention and appeals. |
| CORE-11 | Disputed performance review | Flag/hold, give reasons, request re-review and record revised human assessment; production authorizes judge/owner actions; no winner while hold active. |
| CORE-12 | Final Showdown presentation | Show host cue, contestant reveal, replay, C.O.R.E. analysis, judge review, frozen vote contribution, trial result; existing original art/music and accessibility controls; no official result from demo. |

## 3. Stage integration
Stage 1: Optional $2 motion card, four seconds 9:16; no C.O.R.E. payment or requirement to qualify. Future consented original footage may be compared to selected references; preserve separate Motion/Still/Championship generators. Stage 2: free still cards/voting with no mandatory account; one independent like per voter per card; matchup ballots separate. C.O.R.E. has no access to alter qualification likes or ballot totals. Stage 3: only server-confirmed qualifying approved still cards (1,000 accepted verified independent likes) and verified unique contestant/category/division placement, same-category 64 field/smaller approved brackets. 63 matches for 64. C.O.R.E. handles evidence only, no seat/advance authorization. Trial is a simulated exhibition, not Stage 3 eligibility or official points; neither demo contestant nor votes are real. No use of synthetic result in official archive.

## 4. S.M.I.E. integration contract (proposed read-only)
Reference adapter request: referenceId, sport, moveId, catalogVersion; response: referenceId, version, category, moveLabel, source, permissionStatus, reviewStatus, clipId, phase markers, explanation, optional keypoint stream, provenance hash. Fail closed on missing rights, mismatched sport, unapproved or unknown reference. Demo values are synthetic fixture references, not athlete records. In future resolve only published, rights-cleared records; #008 catalog has 335 candidates, not automatically approved media; no fabricated attribution, no real athlete likeness in demo. S.M.I.E. on-demand discovery, avatar generation or animal competition not approved by #009A. Preserve original #009 archive.

Analysis input: trial/match ID, participant alias, media revision/hash, declared move/pathway, consent state, reference version (if recreation), timebase, camera metadata, tracking confidence/occlusion. Output: versioned evidence list with timestamps, units, observed phase, confidence, limitation and review status. Exclude private participant identifiers from public display; consent and retention controls before real footage, guardian protection where required. No facial identification, inferential personality claims or public raw pose data. No writes to likes, qualification, bracket, vote, payment or official results tables.

Proposed review-only interfaces (not installed):
- GET /api/studio/core/references/:id — approved reference subset via adapter.
- POST /api/studio/core/trials — isolated trial input with consent check, role gate and idempotency key.
- GET /api/studio/core/trials/:id/evidence — signed/private evidence read.
- POST /api/studio/core/trials/:id/judge-review — authenticated human decision, reason, rubric version and revision.
- POST /api/studio/core/trials/:id/hold — hold/dispute; release requires authorized human review reason.
- GET /api/studio/core/trials/:id/export — redacted trial record; no official-publication endpoint.

Default disabled flag proposed SIGDUEL_CORE_TRIAL_ENABLED; owner/judge role server-side; separate storage and credentials. Existing review branch at 93a132b0b76ce46dd50de9912b75da030f80815d provides still voting, private bracket review and scoring ledger but no C.O.R.E. production engine. Integrate via separate trial module only after approval, not by changing live routes.

## 5. Scoring and human clearance
Approved six human categories: execution 20, originality 15, difficulty 10, precision/control 10, style/presentation 10, challenge or declared move 15 = 80. Public matchup vote 20, proportional to valid votes in specific closed matchup: points = 20 * contestant votes / total. No votes => hold; 1,000 qualification likes never count toward points. No paid vote or score. Tie order total, execution, technical (difficulty + precision + challenge, max 35), public vote, additional showdown. Demo uses whole-number judge entries and complementary hundredth rounding, synthetic frozen 60/40 matchup votes. Example values are not AI predictions or real votes. Human must actively confirm scores and clear disputes before the trial result can appear. This is an illustration of human signoff, not authenticated judging. Real judges must remain independent, authorized and able to override, abstain or request replay without coercion. No new prize or classification entitlement.

## 6. Show running order (two-person trial)
1. Lil Darrl host text cue introduces synthetic contestant A and B and reference (no existing art substitution).
2. Display reference move: four-second controlled arm raise (synthetic skeleton, not filmed athlete).
3. Replay both known fixture timelines simultaneously; scrub/step/slow down, compare peak angle and time.
4. C.O.R.E. calculates reference deviation and timing from 2D keyframes. Tracking confidence is deliberately assigned fixture metadata, not a real model. Low-confidence switch simulates occlusion and makes comparison unavailable for B. Original move selection displays declaration, removes reference-comparison claims.
5. Judge reviews the evidence, enters six scores per contestant manually; synthetic vote contribution calculated independently. Hold and resolve dispute with reason; confirm human reviewed. Trial outcome only, not public/official.
6. Elk Rat celebration cue as text only; export JSON performance record including evidence, limitations, scores, synthetic votes, reviewer acknowledgement and dispute reason. Reset loses local session.

## 7. Acceptance and validation gates
Trial: offline HTML opens without network; fixture comparison math reproducible; pause/replay scrub, 0.5x speed, original declaration; missing/low confidence evidence withheld; valid human score bounds; no decision without confirmation, hold release reason; no-vote hold; correct 35-point tie-break and final tie -> additional showdown; JSON marked trial and no official result ID; no network, no production flag/storage. Browser test sample and engine tests provided. Synthetic pose and vote fixtures do not verify C.O.R.E. recognition accuracy, technical difficulty or fairness.
Before integrated trial: separate approval, private synthetic/staged environment, correct repo SHA and existing review CI; preserve current artwork and all #001–008; new #009A owner approval file; require permission and source version, isolated audit and role enforcement; test invalid input, stale revisions, duplicated evidence, unsupported categories, accessibility, direct route denial and export. 
Before real contestants: documented informed consent/permissions and deletion/retention, privacy and youth safeguards, sport experts label diverse footage; test camera angle, lighting, occlusion, motion blur, device quality, adaptive performance and fail-closed behavior; compare judge agreement and systematic error across relevant groups with consent; independent reviewer and human decision signoff; no mandatory automated scoring. Establish quantitative accuracy and abstention criteria with experts; no guessed thresholds promoted to production. Before official live show: owner separate release approval, legal/rights review, integrity verification, confirmed bracket identity and independent matchup ballot controls, verified official result clearance; no production merge from trial.
