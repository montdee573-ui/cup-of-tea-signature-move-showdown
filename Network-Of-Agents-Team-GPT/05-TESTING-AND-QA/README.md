# Testing and QA

Record actual results, never inferred passes. Preserve originals and stable test identifiers. Aggregate suite totals must not be mapped to individual test IDs without evidence.

## Test record template

| Field | Required information |
| --- | --- |
| ID / feature | Stable test ID and acceptance criterion |
| Version | Commit or build identifier |
| Environment | Local, isolated staging, browser, physical device or live |
| Dataset | Synthetic or authorized test data; no private content here |
| Steps / expected | Reproducible action and expected result |
| Observed | Actual outcome, including failure or blocked reason |
| Evidence | Public-safe evidence reference and timestamp |
| Result | NOT RUN, PASS, FAIL, BLOCKED or NOT APPLICABLE |

Automated tests, browser demonstrations, physical-device acceptance, live operations and payment tests are distinct. A local pass does not prove the same feature is deployed or available to participants. Do not execute real-money or public contest tests under a no-spending or private-only assignment.
