# Postmortems and verified checkpoints
Append dated evidence; do not alter historical approvals. Initial entries are documented checkpoints, not claimed reproduced defects.

| Date | Observed issue/checkpoint | Prevention | Evidence / status |
|---|---|---|---|
| 2026-12-15 | Anonymous browser identifiers do not prove unique voters; historical public voting routes needed review | Separate ledgers, validate duplicate/void cases, default-off legacy routes; independent acceptance required | [Finalization index](../../owner-finalizations/FINALIZATION-INDEX.md); CI 49640806301 on 750b562 only |
| 2026-12-17 | Earlier #009 exclusion superseded by explicit #009/#009A development approval | Always load current index; approval ≠ implementation | [Approval commit e1d410b](https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/commit/e1d410bc8696f190984c9f70a7afb09880348c0c); source integration pending |
| 2026-12-17 | GitHub Pages demo is not a verified backend | Keep demonstration claims distinct; fail closed for live functionality | Owner-designated demo URL and prior reconciliation; no fresh endpoint test in this setup |

## New entry template
Date/time + exact SHA; symptoms; reproduction and expected vs actual; root cause (verified or unknown); scoped correction; test commands and results; regression prevention; owner decision/release gate; links. Never fabricate root causes, tests, reviewer feedback or successful publication.

### 2026-12-17 — First LOOP-002 review increment
Legacy free threshold output is not a paid Showdown authorization. Added separate pure candidate classifier preserving existing free calculation, requiring proposed exact price, verified nonrefunded purchase and same-motion lineage. 12/12 local tests on Node 24.24.0, including 3 new test cases, based on e25bbd8. Review-only; no database/API or production test. See [review evidence](../../owner-finalizations/QM-001-PATH-CLASSIFICATION-REVIEW-2026-12-17.md).

### 2026-12-17 — #009/#009A integration and template reconciliation
Recovered original archives with SHA256 manifest. Added disabled synthetic reference/evidence adapter. 4/4 new tests, 12/12 recovered tests passed; no full PR gates. Rejected timestamp tie-break/automatic AMOE interpretation because they conflict with current approved rules. See [integration review](../../owner-finalizations/009-009A-INTEGRATION-REVIEW-2026-12-17.md).

### 2026-12-17 — LOOP-002 private candidate CI failure
Candidate `bd4742eae41ddf955784672a9fb81de16e32d4e2`, standing review `02449f36d1ac8a5446ed27f2a528212679949750`, main `49c83d03716107334b22066614c9edaa8fcc954e`. [CI run 50186608413, job 154772875604](https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/actions/runs/50186608413/job/154772875604): exact checkout, Node 22.24.0, pnpm 10.34.10, frozen install and browser setup succeeded. `pnpm run typecheck` exited 2: seven TS18046 diagnostics on lines 23–25 of `artifacts/api-server/src/routes/core-review-api.review.test.ts`, because `Response.json()` values are `unknown`. All later package/build/Express/browser checks skipped, not failed or passed. Previous 28 local tests do not satisfy gates. Proposed correction (not applied/tested): parse response bodies using shared `CoreReviewResponseSchema`, assert and narrow evidence status before checking variant-only fields; keep all authorization/disabled/invalid-query/POST rejection assertions. Local complete-checkout attempt failed DNS resolution for github.com; pnpm not on PATH. Candidate retained unchanged; no promotion, PR or production. Compare shows candidate 1 ahead and 4 behind standing (merge base efd18027); safe fast-forward unavailable even after tests pass; reconcile latest documentation/CI changes in isolated branch and rerun gates before seeking promotion approval. No approved-spec changes. Prevention: require typed boundary parsing and full compiler plus HTTP/browser tests; never bypass failures.
