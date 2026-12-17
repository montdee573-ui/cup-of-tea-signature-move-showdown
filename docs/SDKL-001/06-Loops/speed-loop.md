# SDKL-001 — LOOP-004: Continuous Speed & Performance Loop

## Objective
Measure and optimize SigDuel API latency, database queries, frontend bundle size and build times without changing contest rules or breaking tests.

## Before every run
1. Read /docs/SDKL-001/INDEX.md.
2. Read /docs/SDKL-001/05-Code-Templates/repo-rules.md (existing stack rules), architecture-data.md, code-refactoring.md and deployment-qa.md under 02-Standards, and /docs/SDKL-001/03-Logs/speed-metrics.md.
3. Preserve scoring (80/20/0), bracket seeding and AMOE rules; this loop does not authorize changes to them. Follow INDEX.md release restrictions.

## One target per iteration
1. Measure baseline: run pnpm --filter @workspace/signature-move-showdown build; record Vite gzip chunk sizes, flag JS chunks over 250 kB. Inspect Express 5 Pino response times and Drizzle queries for missing indexes and N+1 patterns. Time pnpm run typecheck and pnpm run build. Use repeatable conditions and synthetic data.
2. Isolate one measured bottleneck.
3. Apply minimal fix: consider React.lazy and Suspense, TanStack Query staleTime without changing voting freshness requirements, image/card optimization, evidence-backed Drizzle indexes on hot columns (matchupId, contenderId, userId), narrow selects, or caching static contest rules. One module per PR on perf/speed-loop-* branched from verified review head; no main changes or deployment.
4. Mandatory gates: pnpm run typecheck; pnpm --filter @workspace/api-server test; pnpm --filter @workspace/signature-move-showdown test; full regression and repository-required gates. Re-measure the same metric under comparable conditions. Discard candidate changes if any test fails or improvement is below 5%; preserve unrelated work. Missing measurements or unavailable tests block acceptance.
5. Append date, target and before/after metric, winning pattern and status to speed-metrics.md; record commit, measurement conditions and test evidence. Build and QA loops may retrieve this log.

No live payments, official scoring activation, spending, deployment or production data. Documentation alone does not schedule execution.
