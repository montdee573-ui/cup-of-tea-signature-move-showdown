# Privacy and cookie notice — draft, not ready to publish
Operator [legal name and address]; contact [privacy email or form]; effective date [date]; audience/jurisdictions [approved]; policy version [version]. Describe actual practices before publication; do not copy assumptions into a live statement.

## Data inventory from reviewed code
| Data | Current review evidence | Purpose / outstanding |
|---|---|---|
| Still image (JPEG/PNG) | 5 MB input limit; server re-encoding, private object storage, approved image visible | Contest entry, moderation; verify actual storage security and deletion |
| Display name, move, sport, division, submission ID | Submitted in metadata; approved card fields public | Do not require real legal name for public display; explain public visibility |
| Rights consent | Boolean required, creation/consent evidence in database | Add version, exact scope, withdrawal mechanism, subject/guardian evidence as applicable |
| Signed browser identifier | sigduel_anonymous_voter; HttpOnly, SameSite, /api; Secure in production configuration | Count same-browser likes and prevent repeats; cannot establish a distinct human |
| Network-derived rate bucket, vote/event times | HMAC-derived buckets and server events/like records | Abuse prevention; retention and deletion unimplemented/unverified |
| Legacy video, email, promoter, checkout data | Separate routes and providers outside new still flow | Inventory all routes, vendors, logs and actual purposes before any public policy |

Proposed disclosure: browsing and free voting require no account or email. We use limited identifiers and security records to operate voting and reduce abuse. An approved card's image and public display fields can be viewed and shared; third-party copies may remain even after removal. Explain actual service providers and permitted disclosures, legal requests, transfers, security and contact methods, deletion/access rights, retention periods, cookie choices and consequences (clearing the browser identifier may disrupt duplicate protection). Never call all data anonymous or promise specific retention until tested.
## Internal requirements
Define retention by category (pending/rejected images, approved media, likes, abuse data, consent records, backups), publish approved durations, verify deletion including storage, redact logs, restrict owner access, test data requests, incident procedures, provider agreements and backups. Do not enable ad tracking/profiling or biometric identity processing by default. FTC COPPA applicability, actual knowledge and under-13 audience handling must be reviewed; a generic checkbox is not verifiable parental consent.
