-- Isolated staging/review only. No production deployment authorized.
BEGIN;
CREATE TABLE IF NOT EXISTS sigduel_championship_review_records (
 id text PRIMARY KEY,
 ordered_card_ids jsonb NOT NULL CHECK(jsonb_typeof(ordered_card_ids)='array'),
 score_records jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(score_records)='object'),
 scoring_rules jsonb NOT NULL CHECK(jsonb_typeof(scoring_rules)='object'),
 revision integer NOT NULL DEFAULT 0 CHECK(revision>=0),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sigduel_championship_review_history (
 id text PRIMARY KEY,
 bracket_id text NOT NULL REFERENCES sigduel_championship_review_records(id) ON DELETE CASCADE,
 revision integer NOT NULL,
 action text NOT NULL CHECK(action IN ('create','draft','clear')),
 match_id text,
 evidence jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(bracket_id,revision)
);
COMMIT;
