-- =============================================================================
-- 006_bulletin_start_year.sql
-- Bulletins feature, step 5.3 (2026-12-09).
-- Target database: the app DB (DB_APP_NAME, e.g. webgis_app). NOT the Geo DB.
--
-- What it does:
--   organizations.bulletin_start_year: the year that bulletin_start_number
--   belongs to (chosen 09/12/2026). In that year the next number is the
--   larger of (largest number + 1) and the start number, so it can also jump
--   ahead; every other year starts at 1. Without it a start number of 914
--   set in 2026 would also start 2027 at 914.
--   A start number other than 1 must name its year.
--
-- Existing rows stay valid: every organization had bulletin_start_number = 1
-- (checked on production 09/12/2026), and the new column is NULL.
--
-- Runs in one transaction: either everything is applied or nothing is.
-- Not re-runnable: a second run fails (column already exists) and rolls back.
-- =============================================================================

BEGIN;

ALTER TABLE organizations
  ADD COLUMN bulletin_start_year smallint
    CONSTRAINT chk_organizations_bulletin_start_year
    CHECK (bulletin_start_year BETWEEN 2000 AND 2100),
  ADD CONSTRAINT chk_organizations_bulletin_start_pair
    CHECK (bulletin_start_year IS NOT NULL OR bulletin_start_number = 1);

COMMIT;
