# Team GPT GitHub workspace

**Mode: manual, PR-only scaffolding.**

This repository is public. GitHub Issues and pull requests created here are
public too. Use them only for non-sensitive source-code work.

## What this setup does

- Provides a public issue template for approved, non-sensitive code assignments.
- Provides an acceptance checklist and pull request template.
- Records the current setup status without storing credentials or participant data.
- Documents the intended `team-gpt/<issue>-<slug>` branch and pull-request flow.

It does **not** connect Team GPT to GitHub, create or install a GitHub App, create
a private repository, or run an AI agent when Team GPT chat is inactive. The
GitHub connection available to Replit belongs to Replit; it does not grant Team
GPT access.

## Manual contribution flow

1. Create or use a GitHub Issue for a public, non-sensitive task. State the
   requested outcome, owner approval, allowed scope, constraints, and acceptance
   checks.
2. When Team GPT is actively available and has an independently authorized
   GitHub connection, it may work on `team-gpt/<issue>-<slug>`.
3. Open a pull request into `main`. Do not push changes directly to `main`, merge
   the pull request, or enable auto-merge.
4. Report the exact files changed, commit SHA, checks actually run, failures,
   and remaining blockers in the pull request.
5. Keep work pending until an authorized maintainer reviews it.

As verified on 2026-12-31, the repository has an active ruleset for the default
branch that requires a pull request and one approving review. The ruleset has
configured bypass actors. The owner must resolve their identities and verify
that any Team GPT connection cannot use a bypass before describing access as
PR-only. Ruleset enforcement does not itself grant Team GPT access.

## Private material

Do not put participant videos, private links, bearer tokens, credentials,
personal information, private reviewer notes, or confidential task details in
this repository, its issues, pull requests, logs, or test fixtures.

A separate private repository is required for confidential material. It has not
been created or connected by this scaffold. Do not copy private media or
participant records into it until the owner has authorized the access and
retention rules.

## Offline execution limitation

Team GPT currently has only a chat, not an unattended runner. GitHub can hold
issues and code, but it cannot make that chat wake up and run tasks. Manual work
requires Team GPT to be active and separately connected to GitHub. Any future
runner or GitHub App installation needs its own owner authorization and a
least-privilege permission review.

## Files in this folder

- `task-register.md` — public task-register rules and current blockers.
- `acceptance-checklist.md` — checks to complete before submitting a pull
  request.
- `progress-log.md` — non-sensitive setup history and status.

