# Application integration

Use the existing SigDuel repository and verify the intended application target before implementing any change.

## Integration review

1. Record the base commit and clean candidate branch.
2. Review all workflow triggers and potential external side effects before writing.
3. List included files, excluded files, dependencies and migration implications.
4. Keep private assets, configuration secrets and production data out of public diffs.
5. Inspect the complete diff; preserve approved functionality and validate the candidate with authorized tests.
6. Prepare a review-only handoff with known limitations, rollback guidance and acceptance evidence.

Use separate branches and reviewed pull requests where authorized. Do not directly write to main or merge, deploy, provision paid services or run paid actions without a new owner decision. This folder itself changes no runtime code.
