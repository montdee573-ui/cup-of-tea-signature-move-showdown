# SDKL-001: Continuous Speed Loop Metrics Log

## Target Thresholds
- API P95 Response Time: < 120ms
- Initial Frontend JS Bundle (Gzipped): < 200 kB
- Full Monorepo Typecheck + Build: < 25s

## Iteration History

| Date | Target Module | Before | After | Optimization Applied | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-17 | Baseline | TBD | TBD | Initial loop setup | PENDING |

| 2026-12-17 | Synthetic 64-contestant bracket preview | P95 0.1886–0.2402ms (3 trials) | Not measured | Baseline only; no runtime changes | BASELINE MEASURED |

### LOOP-004 / iteration 001 — local synthetic baseline (2026-12-17, Central)

- Source revision: `d0d5810aea4597a398a05c4469bee20dc2d4a522`.
- Node v24.24.0, pnpm 11.25.0. Local extracted source/tests, not a complete monorepo checkout.
- Workload: 64 synthetic contestants, 63 matches, 6 rounds; seven pure championship-preview calls per sampled workload. 300 warmups followed by three groups of 1,500 timed workloads using monotonic performance.now().
- Trial results (milliseconds per workload):

| Trial | Samples | P50 | P95 | P99 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1500 | 0.0881 | 0.2402 | 1.0717 |
| 2 | 1500 | 0.0898 | 0.1886 | 0.2791 |
| 3 | 1500 | 0.0903 | 0.1984 | 0.3266 |

- Extracted-source local checks: 16/16 passed. This is not full package CI.
- HTTP API P95: not measured; no running instrumented API.
- Initial frontend gzipped JavaScript: not measured; no built frontend bundle.
- Full monorepo typecheck + build: not measured; full checkout and installed dependencies unavailable.
- No verified bottleneck, before/after comparison, or >=5% improvement; no optimization accepted. These microbenchmarks do not demonstrate compliance with the HTTP latency target.
- Private 009/009A interface candidate `bd4742eae41ddf955784672a9fb81de16e32d4e2`: full gates and integration still pending; no recorded workflow run found for that revision at check time.
- Next: obtain complete checkout with pinned pnpm dependencies, run both package tests and root typecheck/build, measure real API and initial compressed bundle, then repeat identical baseline workload for any proposed performance change. Preserve contest rules, free entry and production hold.
