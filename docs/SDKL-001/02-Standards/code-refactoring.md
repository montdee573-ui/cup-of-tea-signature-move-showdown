# Code refactoring
- Start from exact review HEAD and current index; inspect existing modules, tests, call sites and dependencies. One approved requirement or defect per scoped change.
- Preserve behavior, art, historical files and public route contracts unless an explicit approval authorizes a change; don't rewrite unrelated modules or lockfiles.
- Write characterization/acceptance tests before changing critical behavior. Separate pure scoring/qualification logic from I/O, rendering and provider integrations. Prefer small functions and explicit error paths.
- Never add unsolicited dependencies, services, secrets, live provider calls or spend. Use synthetic data and mock adapters.
- Review diff for regressions, type/lint/test results, accessible navigation, fail-closed gates and security. Record command, output summary, SHA and limitations. If tests unavailable or failing, don't commit as verified.
- Recheck branch HEAD; avoid overwriting concurrent changes. Use non-destructive commit/update on review branch; if conflicts occur stop and reconcile. Never force-push, merge to main or deploy.
- Document status and changed files in finalization index or linked evidence. Never label an approved specification implemented without source and acceptance evidence.

## Owner-supplied reference checklist
- DRY: keep approved scoring weights and qualification/bracket thresholds in one authoritative configuration module; do not duplicate hardcoded values across scripts. Audit existing implementation before consolidating.
- Small, reversible steps; fail fast with actionable validation errors at every boundary (player IDs, accepted like counts, entries and eligibility).
