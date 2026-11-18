\set ON_ERROR_STOP on
BEGIN;
-- All historical tables, fixtures and checks are rolled back together.
CREATE SCHEMA purchase_revision_dry_run;
SET LOCAL search_path = purchase_revision_dry_run;
\ir migrations/20261030174500_init_users/migration.sql
\ir migrations/20261104131500_add_research_types/migration.sql
\ir migrations/20261105160500_add_purchase_requests/migration.sql
\ir migrations/20261108230000_optional_request_owner/migration.sql

INSERT INTO users(id,name,identifier,email,password_hash,role,updated_at)
VALUES ('admin','Admin','admin','admin@test.invalid','test','admin',now()),
       ('owner','Owner','owner','owner@test.invalid','test','pengaju',now());
INSERT INTO research_types(id,name,allocated,updated_at) VALUES ('research','Research',1000000,now());
INSERT INTO purchase_requests(id,owner_id,research_id,item,quantity,unit_price,required_date,status,updated_at)
SELECT id, 'owner', 'research', id, 1, 100, '2026-12-15', status::request_status, now()
FROM (VALUES ('pending','approved'),('rejected','ordered'),('accepted','approved'),
  ('cancelled','cancelled'),('deleted','approved'),('unknown','pending_review'),('rab','pending_review')) r(id,status);
UPDATE purchase_requests SET deleted=true WHERE id='deleted';
UPDATE purchase_requests SET rab_document_id='local-document',rab_item_id='local-item' WHERE id='rab';
UPDATE purchase_requests SET invoice_amount=123.45,invoice_date='2026-11-17' WHERE id='accepted';
INSERT INTO request_replacement_proposals(id,request_id,url,unit_price,reason,previous_unit_price,origin_status,status,created_by_id)
SELECT id || '-proposal', id, 'https://example.test/new', 120, 'Unavailable', 100,
  'approved', status::replacement_proposal_status, 'admin'
FROM (VALUES ('pending','pending'),('rejected','rejected'),('accepted','accepted'),
  ('cancelled','pending'),('deleted','pending')) p(id,status);

\ir migrations/20261118000100_purchase_revision/migration.sql
DO $$
BEGIN
  IF (SELECT count(*) FROM purchase_requests) <> 7 THEN RAISE EXCEPTION 'Requests lost'; END IF;
  IF (SELECT count(*) FROM request_replacement_proposals WHERE proposed_by_role='admin') <> 5
    THEN RAISE EXCEPTION 'Legacy reviewer provenance lost'; END IF;
  IF (SELECT count(*) FROM request_replacement_cases) <> 2 THEN RAISE EXCEPTION 'Incorrect legacy cases'; END IF;
  IF NOT EXISTS (SELECT 1 FROM request_replacement_cases WHERE request_id='pending' AND status='awaiting_review')
    THEN RAISE EXCEPTION 'Pending review not preserved'; END IF;
  IF NOT EXISTS (SELECT 1 FROM request_replacement_cases WHERE request_id='rejected' AND status='awaiting_link')
    THEN RAISE EXCEPTION 'Rejected case cannot be resubmitted'; END IF;
  IF NOT EXISTS (SELECT 1 FROM purchase_requests WHERE id='rab' AND purchase_kind='rab' AND rab_source_item_id IS NULL)
    THEN RAISE EXCEPTION 'Local RAB provenance lost'; END IF;
  IF NOT EXISTS (SELECT 1 FROM purchase_requests WHERE id='unknown' AND purchase_kind IS NULL)
    THEN RAISE EXCEPTION 'Unknown source was guessed'; END IF;
  IF NOT EXISTS (SELECT 1 FROM purchase_requests WHERE id='accepted' AND invoice_amount=123.45 AND invoice_date='2026-11-17')
    THEN RAISE EXCEPTION 'Invoice changed'; END IF;
  BEGIN
    INSERT INTO request_replacement_cases(id,request_id,origin_status,reason,requested_by_id)
      VALUES ('duplicate','pending','approved','duplicate','admin');
    RAISE EXCEPTION 'Duplicate open case was allowed';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
END $$;
ROLLBACK;
