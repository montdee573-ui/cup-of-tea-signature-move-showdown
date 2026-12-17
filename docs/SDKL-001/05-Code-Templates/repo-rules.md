# Repository rules (owner-directed December 17)
- Use pnpm only. Root package.json's preinstall removes package-lock.json and yarn.lock and rejects non-pnpm user agents. Preserve pnpm lockfile and workspace config; no npm install or yarn.
- Apps belong under artifacts/, shared libraries under lib/ using the existing workspace package conventions, automation tasks under scripts/. Do not move existing code merely to conform; use current module ownership.
- Before opening any review/* pull request, run pnpm run typecheck and pnpm run build in a complete checkout of the exact candidate commit, plus relevant tests. Record command, exit status, SHA and scope. If either fails or checkout/dependencies unavailable, stop PR creation and report. Local source tests alone do not satisfy this gate. Never merge or deploy.
- Review-only commits still need scoped verified tests and optimistic concurrency. No production changes, funds or secrets.
- Use authoritative existing score and eligibility modules; no alternate timestamp tie breaker, invented legal AMOE, or zero-vote score. `sigduel-core.template.ts` shows safe calls to canonical code.

## Owner-directed interface conventions
- Wouter only (Link/useLocation/useRoute). No react-router-dom.
- TanStack Query or @workspace/api-client-react for server state; no new raw useEffect-fetch loops. Disable cache reuse on private sessions; no optimistic vote-success without a server receipt.
- Shared validation/types in @workspace/api-zod using Zod; database queries use @workspace/db/Drizzle where appropriate. Existing audited transaction patterns must be preserved. No mock-success production endpoints. Public voting stays accountless; owner-only studio uses existing owner-session guard. An idempotency key must be stable across retry of the same vote, backed by server uniqueness/transaction constraints.
- Backend changes must pass `pnpm --filter @workspace/api-server test`; frontend changes must pass `pnpm --filter @workspace/signature-move-showdown test`. Full root gates before a PR. If blocked, keep the changes on a clearly marked candidate branch and do not promote to the standing review branch.
