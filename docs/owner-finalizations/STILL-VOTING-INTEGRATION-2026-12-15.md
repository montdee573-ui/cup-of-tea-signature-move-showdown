# SigDuel — still-card voting and Stage 3 qualification integration
**Owner-approved decisions (December 15, 2026):** Direct free uploaded still cards can qualify with 1,000 verified likes, without buying/linking a motion card. One matchup vote plus independent per-card likes. Public voting is free, no email verification or account/authorization required.

## Delivered in review branch (not deployed)
- Free JPEG/PNG upload (5 MB, server re-encodes to JPEG; 16 MP input cap; private object storage; rights consent timestamp). Pending until owner moderation. New direct upload path currently preserves sport/division and move name; Pro recreation reference linking and merch competition remain separate future work.
- Owner-only moderation routes and page; approval publishes sanitized images; rejection hides images, likes and qualification. No original assets changed.
- Public gallery, shareable card links and one independent like per server-issued anonymous browser ID/card. No email, passwords, sign-in or payments. HMAC-protected HttpOnly SameSite cookie silently issued; stable expiry spans current contest. Server checks approved card, records transactionally with unique PK, ignores same-card duplicates. IP-based issuance and like limits and global issuance/upload limits are proposed anti-abuse choices; tune to allow shared locations fairly. Browser deletion, multiple devices, proxies or bot networks can bypass unique-browser control: **not proof of one unique person**. Do not describe totals as verified human voters. Need real-world anti-abuse review before official placement. No prior matchup votes imported into counts.
- Stage 3: server-only read returns approved cards with >=1,000 independent recorded qualifying likes, grouped/sorted by sport and division. No paid provenance or matchup logic. This is threshold eligibility, not a bracket seeding decision or championship result. No automatic competition activation.
- Existing /showdown preserved as matchup voting; independent still gallery separated from historical video archive. Existing route labels and artwork unchanged except additions/clarification.
- SQL migration and Drizzle schema; additive tables, no deletion of existing data. SQL test uses synthetic card IDs in disposable DB and rolls back. New no-deploy CI workflow restricted to review branch (and manual dispatch).
- No actual database migration, object-store writes, email, payment, live service activation or production deployment performed.

## Routes (same-origin JSON unless stated)
| Method and path | Behavior |
|---|---|
| POST /api/still-cards | Raw image/jpeg or image/png, X-Still-Card-Metadata base64url UTF-8 JSON with displayName, moveName, sport, division, consent=true. Returns pending ID; no purchase. |
| GET /api/still-cards?offset=0 | Approved public cards and independent like counts; 50/page. |
| GET /api/still-cards/:id | Approved card details only. |
| GET /api/still-cards/:id/image | Approved sanitized JPEG only, no-store. |
| POST /api/still-cards/:id/likes | JSON {}; signed anonymous cookie silently issued if absent; repeat same identifier returns alreadyLiked; no client count accepted. |
| GET /api/stage3/qualification?offset=0 | Returns threshold=1000 and approved threshold-reaching cards; no bracket placement. |
| GET /api/studio/still-cards | Authenticated existing owner session, list pending/approved/rejected. |
| GET /api/studio/still-cards/:id/image | Owner-only private review image. |
| POST /api/studio/still-cards/:id/review | Owner-only JSON status approved/rejected. |
API contract here is review-scoped; uses same-origin native fetch, not generated client. Incorporate in canonical OpenAPI and regenerate bindings with full repo tooling before final production review.

## Enabling staging only
Disabled fail-closed unless SIGDUEL_STILL_VOTING_ENABLED=true and SIGDUEL_VOTER_SECRET (stable random secret, >=32 chars) is configured. Keep secret server-only; rotation requires migration plan to avoid duplicate identities. Use HTTPS in production (Secure cookie); cookie path /api. Private object-storage configuration and ffmpeg/ffprobe required. Back up staging DB, apply additive migration on staging only, run SQL test on disposable test DB, verify database permissions, object-store cleanup and storage/media security. No activation of live service authorized by this commit. Review retention and purge old rate events and rejected uploads; implement production moderation history, abuse review, per-contest isolation, scalable keyset pagination/indexes and accessibility tests before launch. The current DB counts are cross-current-contest only; no season reset authorized.

## Verification
Local: six tests passed (anonymous signature/forgery/expiry, IP digest, 999/1000/duplicate/rejection, real image sanitize, invalid image). Previous four qualification helper tests remain in branch. No local workspace dependencies, PostgreSQL, browser or service credentials, so complete typecheck/build, disposable PostgreSQL tests and API integration are CI/review gates. No live vote was cast. Pending: API+browser tests including repeat same-cookie concurrent likes, 999/1000, cross-card likes, invalid/rejected upload, public vs owner access, revoked/abusive vote adjudication, actual staging storage, secure cookie behind proxy, and abuse/bot limits.

## API integration test increment
Added an Express route test that uses the actual owner-cookie verification, disposable PostgreSQL, actual synthetic image decoding and a test-only storage substitute. It tests disabled service, direct upload without payment, consent gate, approval/privacy, anonymous cookie, concurrent duplicate likes, one voter liking two cards, untrusted submitted count ignored, 999/1,000 Stage 3 boundary, rejection and visibility. Workflow executes it without production credentials; result pending until GitHub CI finishes. Test storage replacement is used only by the separate test bundle; it is not part of live storage operations.


## First CI result and missing-artwork recovery
GitHub Actions run 49640262789 on e3d4d878f43bed3228fadc1b36a980805fd84f7c: all ten local/CI unit tests, disposable PostgreSQL migration and threshold assertions, workspace library typecheck, API typecheck and frontend typecheck passed. Frontend production build failed on missing attached_assets/The_Fadeaway_Basketball_Print_1795888492641.png; API build was skipped. Fifteen hard imports refer to assets absent from the current GitHub tree and exact-filename Library search found none. Adopted the existing recovery-independent-hosting branch component at b951aee86a2c4b7b5b56c0178d0eb23eb5b241d3. It preserves original filenames and design code; missing collection assets produce an explicit temporarily-unavailable status rather than a broken build or substitute art. No image bytes changed, generated or deleted. Restore the actual original PNGs from source project/archive before storefront visual acceptance. The next CI run includes the API integration test and this recovery guard.
