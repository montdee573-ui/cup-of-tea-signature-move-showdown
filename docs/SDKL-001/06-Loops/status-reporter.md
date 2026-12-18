# SDKL-001 — GitHub status reporter (LOOP-005)

Owner: Dee Mont; Cee Mont receives team updates. Status only. Before each run read INDEX.md from current standing review, 03-Logs/postmortems.md and speed-metrics.md. Collect branch heads, timestamps, CI jobs for exact revisions, open PR/issue state, actual scheduler state and evidence from Content. Never infer an unknown test is passing or failing; use NOT RUN, IN PROGRESS, BLOCKED or NOT VERIFIED as appropriate.

Publish only docs/SDKL-001/STATUS_BOARD.md on status/loop-sync-YYYY-MM-DD or a verified dedicated tracking branch. Preserve human checklist choices and manual notes, avoid identical commits/comments, reject stale writes. Record latest verified commit date as such; do not call it a push timestamp without push evidence. Never change main, review source refs, application code, locked specs or deployments. No merging, spending or live operation.

## Active reporter and optional workflow safeguards
Owner approved activation on December 17, 2026. Stable branch: status/loop-sync-2026-12-17. Dedicated Issue #4. Hourly change-only automation enabled; repository-native push-trigger workflow not installed. Existing proposed script/workflow safeguards remain requirements for any later repository-native installation.
- /scripts/report-loop-status.ts: include Build, QA, Content, Speed and reporter; fetch branch refs and record exact SHA; perform tests only on a clean complete checkout with pinned dependency versions; distinguish commands not run from genuine failures.
- .github/workflows/loop-status.yml: avoid writing back to the triggering branch, use dedicated status branch and concurrency controls; exclude reporter commits from feedback triggers. A workflow must be installed in the relevant refs and verified before claiming push-trigger activation.
- Use read-only permissions for collection and testing, limited write permission for the status publication job. Confirm repository settings, pinned pnpm/Node versions and workflow availability. Do not set a guessed issue number or use default #1 (PR).
- Optional issue comment only after verifying the owner-selected number and repository; deduplicate updates and never post private data or secrets. Preserve manual comments. If no issue configured, publish board only.
- Preserve existing automation state; report paused loops; resuming other loops or scheduling additional workflows requires explicit activation direction. No application-code changes by reporter.
