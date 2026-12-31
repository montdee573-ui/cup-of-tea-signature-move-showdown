# Team GPT task register

GitHub Issues are the task register for public, non-sensitive source work. Use
the Team GPT issue template and keep one independently reviewable task per
issue. Do not copy private participant data or confidential notes into Issues.

For each task, record:

| Field | Required information |
| --- | --- |
| Task | Issue number and plain-language title |
| Approval | Owner-approved scope or a public-safe confirmation |
| Scope | Allowed files and expected behavior |
| Constraints | Explicit no-go items, including production or spending limits |
| Acceptance | Observable outcomes and exact checks |
| Status | Proposed, in progress, blocked, or ready for review |
| Branch / PR | `team-gpt/<issue>-<slug>` and its pull-request link |
| Results | Commit SHA, checks actually run, failures, and remaining blockers |

## Current setup record

| Area | Status | Blocker |
| --- | --- | --- |
| Manual public-code PR workflow | Active default-branch PR + one-review ruleset | Bypass actors need identity and access review |
| Team GPT GitHub connection | Unverified | The Replit connection is not Team GPT access |
| Unattended Team GPT execution | Not available | No external runner is connected |
| Separate private repository | Not created | Owner-side repository and access setup remains |
| Confidential media/reviewer data | Excluded | Do not store it in this public repository |

This register describes the public setup only. It is not evidence that a GitHub
App has been created, installed, or granted access.

