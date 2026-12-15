# Critical correction batch — 2026-12-15

Owner-approved specifications #001–#008 are retained; #009 is not approved. This is a review-branch implementation increment, not owner acceptance of production functionality.

- Free voting remains accountless: initialize an anonymous signed browser session before liking or casting a matchup ballot. One ballot per browser session per championship matchup, plus independent per-card likes. Neither a matchup ballot nor purchase counts toward 1,000 likes.
- Stage 3 eligibility counts only active, non-voided likes on an approved still card, irrespective of whether the card came from free upload or optional motion footage. Owner abuse review can void likes by reference and reason; the uniqueness record remains.
- Championship ledger mode separates manual trial counts from server-counted head-to-head results. Owner opens, adjudicates and closes ballots, then the 20 public points use proportionate valid vote share. The approved technical tiebreak remains 35 points. Keep official publication disabled.
- Older upload, showdown and community card routes are default-off, with independent review flags. No change to existing artwork, business/payment setup, or original finalization archives.
- New migration must be applied after existing still-voting and results-review migrations, only on an isolated review database at this stage.
- All review gates remain default-off. No live competition, payment or production activation is authorized.

## Remaining acceptance requirements

Accountless session uniqueness does not establish unique human identity. Cookie resets, multiple devices, automated traffic, suspicious activity review, privacy and retention controls, accessibility, operations and independent security/abuse testing remain outstanding. Verify legacy route coverage and actual public release gates. Re-check bracket qualification after voiding and establish procedures for disputes and corrections after close. Browser and CI evidence are required before technical acceptance. Motion generation from original footage, all three generators, character animation, camera operations, navigation, pricing/commission enforcement, and legal consent integration are still subject to the previous independent review findings. #001–#008 are specification-level approvals, not a claim of fully implemented features. 
