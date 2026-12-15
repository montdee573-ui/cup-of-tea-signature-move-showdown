# Three-card-generator review increment — December 15, 2026
Scope: continue owner-approved original still views and motion-to-still work; no live activation, no new numbered approval, no #009.

## Stage 1 motion generator
Existing provider implementation accepted 2–6 seconds and approximate 9:16. Changed validation of newly generated MP4 results to require exact 9:16 coded dimensions and four seconds on both video stream and container (1 ms ffprobe rounding tolerance). Failure uses existing retry/refund workflow; no artificial padding, music replacement or paid activation. Test synthetic 4s portrait accepted, 3s portrait and 4s landscape rejected; additional boundary/unit tests cover 2s/6s/3.99s/4.01s/invalid metadata. Existing videos are not changed. Actual source capture-to-render and provider sandbox remain to be tested. Existing configurable creator price permits more than $2; official $2 offer needs a compatibility review of old orders/price tests and separate live payment readiness; no checkout toggles changed here.

## Stage 2 still generator
Retains manual frame capture and direct free image upload; adds local-only automatic frame suggestion from seven seekable source frames based on contrast and edge detail, with a selected still preview. This is a bounded picture-quality heuristic, not proof of peak athletic action, identity recognition, a new angle or completed SC-01–12 generation. No footage is sent until the user explicitly submits the selected still through the existing moderated pathway; local photo/video processing does not grant rights. Original artwork is unchanged. Private generated reels remain creative output and are not official performance evidence.
 
## Stage 3 separate championship generator
Keep the approved 14 championship camera operations (CC-01–CC-14) from original #005 and distinct introduction, matchup, advancement, Final Showdown, winner, permanent champion output events. Existing Stage 3 threshold listing is not a championship-result generator. Next implementation should use authoritative bracket and cleared scoring records for matchups, advancement and winner cards; no fake result/award and no client-supplied vote count. Exact capture/output art design remains pending in original Card-Design.md. Do not infer an official bracket placement at 1,000 likes alone. Preserve the original templates and character roles.

## Verification record
- GitHub run 49642743780 on 82c56da: SUCCESS (previous manual frame tool, existing integration/build; no browser-specific test then).
- Local new motion contract unit + real ffprobe synthetic media: both passed.
- Local browser test attempted; Chromium executable missing on the local system. New browser regression included in review CI with synthetic WebM, JPEG output dimensions, no upload from local picker and same-origin video capture. CI outcome pending for this increment. This is helper-level browser coverage; whole app and private access flow still need browser acceptance.
- No live votes, provider calls, payments or database migration into production. Gate for legal and youth/readiness remains closed.
