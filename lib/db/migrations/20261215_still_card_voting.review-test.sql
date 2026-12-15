-- Disposable review DB only. Synthetic records rolled back.
BEGIN;
INSERT INTO sigduel_still_cards (id,display_name,move_name,sport,division,status) VALUES
 ('review-test-card-one','Synthetic A','Move A','Basketball','Open','approved'),
 ('review-test-card-two','Synthetic B','Move B','Basketball','Open','approved'),
 ('review-test-card-rejected','Synthetic C','Move C','Basketball','Open','rejected');
INSERT INTO sigduel_verified_card_likes(card_id,voter_id)
 SELECT 'review-test-card-one','review-voter-'||n FROM generate_series(1,999) AS n;
INSERT INTO sigduel_verified_card_likes(card_id,voter_id)
 VALUES ('review-test-card-one','review-voter-1') ON CONFLICT(card_id,voter_id) DO NOTHING;
DO $$ BEGIN
 IF (SELECT count(*) FROM sigduel_verified_card_likes WHERE card_id='review-test-card-one') <> 999 THEN
  RAISE EXCEPTION 'Duplicate changed count';
 END IF;
 IF EXISTS(SELECT c.id FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.id='review-test-card-one' AND c.status='approved' GROUP BY c.id HAVING count(l.voter_id)>=1000) THEN
  RAISE EXCEPTION '999 incorrectly qualified';
 END IF;
END $$;
INSERT INTO sigduel_verified_card_likes(card_id,voter_id) VALUES
 ('review-test-card-one','review-voter-1000'),('review-test-card-two','review-voter-1');
INSERT INTO sigduel_verified_card_likes(card_id,voter_id)
 SELECT 'review-test-card-rejected','review-voter-'||n FROM generate_series(1,1000) AS n;
DO $$ BEGIN
 IF NOT EXISTS(SELECT c.id FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.id='review-test-card-one' AND c.status='approved' GROUP BY c.id HAVING count(l.voter_id)>=1000) THEN
  RAISE EXCEPTION '1000 did not qualify';
 END IF;
 IF (SELECT count(*) FROM sigduel_verified_card_likes WHERE card_id='review-test-card-two') <> 1 THEN
  RAISE EXCEPTION 'Same voter cannot independently like another card';
 END IF;
 IF EXISTS(SELECT c.id FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.id='review-test-card-rejected' AND c.status='approved' GROUP BY c.id HAVING count(l.voter_id)>=1000) THEN
  RAISE EXCEPTION 'Rejected card qualified';
 END IF;
END $$;
UPDATE sigduel_still_cards SET status='rejected' WHERE id='review-test-card-one';
DO $$ BEGIN
 IF EXISTS(SELECT c.id FROM sigduel_still_cards c JOIN sigduel_verified_card_likes l ON l.card_id=c.id WHERE c.id='review-test-card-one' AND c.status='approved' GROUP BY c.id HAVING count(l.voter_id)>=1000) THEN
  RAISE EXCEPTION 'Withdrawn card still qualifies';
 END IF;
END $$;
ROLLBACK;
