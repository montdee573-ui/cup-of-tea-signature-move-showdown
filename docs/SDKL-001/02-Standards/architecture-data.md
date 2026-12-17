# Architecture and data
Engineering checklist, not new contest policy.
- Define source-of-truth entities and explicit IDs: entrant, original media, motion card, derived still, free still, category/division, vote/like event, moderation, qualification, match, judging/result. Trace lineage; never copy paid eligibility across unrelated cards.
- Server validates input, authorization, media constraints, state transitions and record ownership; client display is not authoritative. Reject malformed requests with safe actionable errors; avoid sensitive logs.
- Use transactional unique keys and idempotency for payment sandbox events, accepted likes and matchup votes. Retries must not increment scores twice. Never assume browser ID proves a unique person; document anonymous fraud limitations.
- Separate qualification likes and closed matchup votes. Preserve audit events for voided entries, corrections and eligibility recalculation, never silently overwrite counts. Use stable ordering and deterministic calculations; explicit rounding/zero-vote cases require approved rules.
- Validate state transitions (draft, submitted, moderated, threshold review, approved placement, review result); default-off production gates. Keep free participation independent of payment; paid path sandbox only.
- Avoid real applicant, payment and youth data in tests. Protect credentials, consent and retention; use synthetic fixtures. No public personal data.
- For each change document schema/route impacts, migration compatibility, concurrency, observed CI and acceptance coverage. If architecture differs, inspect actual source before altering it.

## Owner-supplied reference checklist
- Single source of truth: official scores, bracket matchups and any counsel-approved AMOE verification must be authoritative server-side records in the database; never derive official standings only on a client. Use appropriate related tables rather than forcing unrelated records into one table if doing so breaks integrity.
- Give every accepted vote, submission and advancement request a unique idempotency key; timestamp every score change and vote tally for disputes and tie-break verification.
