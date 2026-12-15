-- REVIEW ONLY. Apply to a staging database after backup/authorization, never automatically to production.
BEGIN;
CREATE TABLE IF NOT EXISTS sigduel_still_cards (
 id text PRIMARY KEY, display_name text NOT NULL, move_name text NOT NULL,
 sport text NOT NULL, division text NOT NULL CHECK (division IN ('Open','Men''s','Women''s','Mixed')),
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
 consent_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now(), reviewed_at timestamptz
);
CREATE INDEX IF NOT EXISTS sigduel_still_cards_status_idx ON sigduel_still_cards(status,created_at);
CREATE TABLE IF NOT EXISTS sigduel_verified_card_likes (
 card_id text NOT NULL REFERENCES sigduel_still_cards(id) ON DELETE CASCADE,
 voter_id text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (card_id,voter_id)
);
CREATE TABLE IF NOT EXISTS sigduel_voting_rate_events (
 id text PRIMARY KEY, bucket text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sigduel_voting_rate_idx ON sigduel_voting_rate_events(bucket,created_at);
COMMIT;
