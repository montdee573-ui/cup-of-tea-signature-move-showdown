# Code templates and no-cost references
Three source-pinned templates reproduce existing project implementations and list dependencies/limits. Use canonical modules, not duplicated production snippets. Local test command: node --experimental-strip-types --test sdk-template-tests/*.review.test.mjs (temporary exact-source files, Node v24.24.0; 9/9 tests passed, no database). Prior CI https://github.com/montdee573-ui/cup-of-tea-signature-move-showdown/actions/runs/50131257527 completed successfully at 37cddfb; voting route/test/migration blobs matched (not fresh integration tests). Re-run relevant tests for any changed source.

## No-cost online references
- OWASP input validation: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html and REST security: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html — boundaries, auth, safe request handling.
- Refactoring.Guru TypeScript state pattern: https://refactoring.guru/design-patterns/state/typescript/example — state transitions; adopt only if compatible with current implementation.
- Express 5 security: https://expressjs.com/en/advanced/best-practice-security/ — secure middleware and API configuration.
- PostgreSQL 16 (CI version) INSERT: https://www.postgresql.org/docs/16/sql-insert.html — parameterized inserts, ON CONFLICT.
- Node test runner: https://nodejs.org/api/test.html — use documentation matching existing runtime and test harness.
No purchase or third-party code copied; inspect license and compatibility before adopting external recipes. No production changes or new dependencies.
