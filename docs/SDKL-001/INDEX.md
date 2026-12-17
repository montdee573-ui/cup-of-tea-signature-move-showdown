# SDKL-001: SigDuel Knowledge and Development Library

Owner: Dee Mont | Head of Projects: Cee Mont | Established 2026-12-17
Scope: review development, QA, content; not effective Official Rules or production authorization.

## Retrieval instructions
1. Always read INDEX.md first from the current verified review-branch commit.
2. Read the authoritative [finalization index](../owner-finalizations/FINALIZATION-INDEX.md) and only the tagged reference(s) needed for the task; follow their exact source references when decisions matter. Record commit SHA and coverage.
3. Never modify 01-Approved-Specs without explicit owner sign-off. If newer approvals conflict, stop and ask; preserve history. Do not infer legal clearance.
4. Record verified changes, tests, blockers and lessons in dated checkpoints; distinguish observed evidence from assumptions. No private or live contestant data in docs.
5. Never change main, deploy, activate payments/official scoring, publish unapproved claims, or spend funds. LOOP-003 may publish approved organic content only to verified @sigduel.

## Directory map
- [01-Approved-Specs/contest-rules.md](01-Approved-Specs/contest-rules.md) — Owner-approved development requirements and pending release gates. **All loops**
- [02-Standards/architecture-data.md](02-Standards/architecture-data.md) — Provenance, voting ledgers, integrity and idempotency. **Build, QA**
- [02-Standards/code-refactoring.md](02-Standards/code-refactoring.md) — Small changes, test boundaries, concurrency and preservation. **Build**
- [02-Standards/deployment-qa.md](02-Standards/deployment-qa.md) — Acceptance matrix, test evidence, rollback and release gates. **QA, Build**
- [03-Logs/postmortems.md](03-Logs/postmortems.md) — Verified historical checkpoints and append-only lesson format. **All loops**
- [04-Playbook/game-and-content.md](04-Playbook/game-and-content.md) — Show pacing, content hooks, rights, duplicate prevention and engagement review. **Content, QA**

- [05-Code-Templates/README.md](05-Code-Templates/README.md) — Source-pinned templates for bracket math, idempotent votes and free still eligibility, with test evidence and free official references. **Build, QA**

- [Repository rules](05-Code-Templates/repo-rules.md) — pnpm, monorepo boundaries and mandatory full PR gates. **Build, QA**
- [Core contest template](05-Code-Templates/sigduel-core.template.ts) — Canonical scoring and free showcase adapter; no duplicate logic. **Build, QA**

- [Express owner route reference](05-Code-Templates/express5-api-route.template.ts) — Candidate private route and schema validation; pending full test gates. **Build, QA**
- [Frontend contest reference](05-Code-Templates/frontend-contest.template.tsx) — Wouter/TanStack Query owner review pattern; pending full test gates. **Build, QA**

## Loop mapping
LOOP-001 continuity is incorporated into LOOP-002; LOOP-002 uses Build and QA tags; LOOP-003 uses Content/Growth tags. Read all-loop references plus only task-specific tags. The library is a retrieval reference, not a model-training mechanism. Engineering guidance is original practical checklists, not book excerpts.
