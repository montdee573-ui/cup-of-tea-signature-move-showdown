# Run SigDuel for development review

**Do not point this checkout at production.** No live credentials, actual contestant data, active checkout, official ballots or outbound mail. This handoff branch organizes specifications; it is not a composite release candidate. Verify and record the exact candidate SHA before each run.

## 1. Local build and gates

Use Node 22 and pnpm 10, consistent with committed review CI. Start from a clean checkout of the candidate you are testing.

```sh
node --version
pnpm --version
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm --filter @workspace/api-server test
pnpm --filter @workspace/signature-move-showdown test
PORT=5173 BASE_PATH=/ pnpm run build
```

Record actual exit codes and test totals. If the backend gate stalls, run the existing bounded suites separately for diagnosis; a partial log or forced exit does not replace the full package gate. Include the dedicated private C.O.R.E. HTTP and browser tests when using the private candidate. Tests requiring Chromium need a working executable; see [QA standards](../SDKL-001/02-Standards/deployment-qa.md).

## 2. Frontend-only browser demonstration

For the pinned DESIGN-004 branch, build the enabled **review-only** fixture:

```sh
PORT=5173 BASE_PATH=/ VITE_SIGDUEL_IDLE_REVIEW=true pnpm --filter @workspace/signature-move-showdown build
```

Serve the resulting `artifacts/signature-move-showdown/dist/public` with SPA fallback in an authorized isolated preview. Deliberately block API requests or serve documented synthetic fixtures; do not point it at an existing real API. Follow the candidate’s idle-motion browser test for desktop, mobile, pause and reduced motion. The flag is default-off in the ordinary build. A capture, CI run, source link or old Pages landing page is not an interactive preview. An independent viewing URL still needs an authorized preview and a signed-out check on the exact build.

## 3. Future isolated runtime acceptance

- Provide a disposable PostgreSQL database, test-only/private media storage, FFmpeg/ffprobe, test-only signing material and fake provider adapters. Apply only the reviewed schema/migration against the disposable database and retain rollback evidence. Never import the commercial flags in historic .replit configuration as staging defaults.
- Build/start the API on isolated infrastructure (package `@workspace/api-server`; `PORT` and disposable `DATABASE_URL` are required). An HTTPS edge should serve the SPA and forward same-origin `/api/*` to the API. An HTTP 200 JSON health response is necessary, not sufficient.
- Keep all public entry, real-voting, paid and outreach capabilities default-off. Where a gate is exercised, enable it only in the isolated environment, use fictional fixtures, and reset it after review. Run signed-out/authorized role cases, approved receipt reopening, same uploaded bytes visible in review, moderation/appeal, privacy-safe duplicate controls, and backup/recovery. Do not upload a real minor’s information or use payment credentials.
- After the test, collect the exact SHA, workflow links, synthetic flags, results, p95 and first-load metrics. A release approver must independently verify the same deployed revision, effective terms and launch permissions.

## Current evidence

- [Standing review CI](https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/actions/runs/50331243992), `3d0b82f`: scoped Express/PostgreSQL, review scoring, browser and build checks passed.
- [DESIGN-004 CI](https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/actions/runs/50331847901), `fa9d62a`: root typecheck/build and browser checks passed; full committed backend gate failed.
- [Private #009/#009A CI](https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/actions/runs/50331865799), `e9b9fe1`: private HTTP, browser and synthetic engine checks passed; full committed backend gate failed. The term “private” describes the gated app feature, not GitHub repository visibility.
- Separately, uncommitted fixture corrections on both secondary candidates passed all four backend suites locally (23 merchandise, 18 move submissions, 28 contest results, 49 creator cards; plus 2 runner checks; private CORE also 1/1). The local route-splitting patch reduced enabled entry JS from 219.02 to 138.06 kB gzip. These fixes are not part of this documentation branch, do not clear remote CI, and do not establish a production load time.

## Independent reviewer: first report

Start with the handoff and record the exact revision and environment. If an isolated browser URL works, attempt one fictional free upload, reopen its receipt in a fresh browser, confirm the same media is visible in private staff review, and verify still-card approval. If no such URL is available, mark the runtime test blocked and review the documents only. Report what you reproduced, the three highest-priority findings, and what remains untested directly to Dee Mont. Do not use real entrants, live payments, or production credentials. This is not approval to open the contest.
