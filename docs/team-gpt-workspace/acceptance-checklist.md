# Team GPT pull request acceptance checklist

Use this list for each manual Team GPT pull request.

## Before work

- [ ] The issue is public-safe and contains no participant data, private links,
      credentials, or confidential review notes.
- [ ] The owner-approved scope and prohibited actions are explicit.
- [ ] The task does not duplicate or conflict with active work.
- [ ] The target is a work branch and a pull request into `main`.
- [ ] No new permissions, paid services, production changes, or deployment are
      implied by the task.

## Before opening a pull request

- [ ] The change stays within the approved scope and preserves existing contest,
      voting, qualification, and judging behavior unless explicitly authorized.
- [ ] Only non-sensitive source, tests, and documentation are included.
- [ ] The exact test commands were run, and their results are reported accurately.
- [ ] Unrun checks, failures, and environmental limits are listed.
- [ ] The issue, changed files, commit SHA, and remaining blockers are recorded.
- [ ] No credentials, private media, participant evidence, or private URLs appear
      in the diff, issue, logs, or test output.
- [ ] The pull request is not merged and auto-merge is not enabled.

## Review status

As verified on 2026-12-31, the default branch has an active ruleset requiring a
pull request and one approving review. Configured bypass actors can bypass some
rules; the owner must resolve their identities and confirm a Team GPT identity
does not inherit a bypass before relying on PR-only behavior. This ruleset does
not grant Team GPT access.

