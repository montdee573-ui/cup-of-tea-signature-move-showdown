-- Review-only; additive; existing review records remain trial mode.
BEGIN;
ALTER TABLE sigduel_championship_review_records ADD COLUMN IF NOT EXISTS vote_source text NOT NULL DEFAULT 'trial' CHECK(vote_source IN ('trial','ledger'));
CREATE TABLE IF NOT EXISTS sigduel_championship_match_review (
 bracket_id text NOT NULL REFERENCES sigduel_championship_review_records(id) ON DELETE CASCADE,
 match_id text NOT NULL, left_id text NOT NULL,right_id text NOT NULL CHECK(left_id<>right_id),
 status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
 opened_at timestamptz NOT NULL DEFAULT now(),closed_at timestamptz,
 left_count integer,right_count integer,
 PRIMARY KEY(bracket_id,match_id),
 CHECK ((status='open' AND closed_at IS NULL AND left_count IS NULL AND right_count IS NULL) OR (status='closed' AND closed_at IS NOT NULL AND left_count IS NOT NULL AND right_count IS NOT NULL AND left_count>=0 AND right_count>=0))
);
CREATE TABLE IF NOT EXISTS sigduel_championship_match_votes_review (
 id text PRIMARY KEY,bracket_id text NOT NULL,match_id text NOT NULL,
 voter_id text NOT NULL,choice_id text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
 voided_at timestamptz,void_reason text,
 FOREIGN KEY(bracket_id,match_id) REFERENCES sigduel_championship_match_review(bracket_id,match_id) ON DELETE CASCADE,
 UNIQUE(bracket_id,match_id,voter_id),
 CHECK ((voided_at IS NULL AND void_reason IS NULL) OR (voided_at IS NOT NULL AND void_reason IS NOT NULL))
);
COMMIT;

-- Retain voided likes as uniqueness tombstones and exclude them from qualification.
ALTER TABLE sigduel_verified_card_likes ADD COLUMN IF NOT EXISTS review_id text NOT NULL DEFAULT gen_random_uuid()::text, ADD COLUMN IF NOT EXISTS voided_at timestamptz, ADD COLUMN IF NOT EXISTS void_reason text;
CREATE UNIQUE INDEX IF NOT EXISTS sigduel_like_review_id_idx ON sigduel_verified_card_likes(review_id);
