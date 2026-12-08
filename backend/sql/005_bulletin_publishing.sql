-- =============================================================================
-- 005_bulletin_publishing.sql
-- Bulletins feature, step 5.1 (2026-12-08).
-- Target database: the app DB (DB_APP_NAME, e.g. webgis_app). NOT the Geo DB.
--
-- What it does:
--   1. bulletins: publishing columns (number, year, issue time, publish time,
--      manual flag, generated docx/pdf). A PUBLISHED row must have number,
--      year, issued_at and published_at; a DRAFT must not. No two bulletins
--      of one organization share a number in the same year.
--      There is no separate counter table: the backend gives the next number
--      as max(bulletin_number) + 1 of the organization and year (or
--      organizations.bulletin_start_number when the year has none yet),
--      inside a transaction that locks the organization row (step 5.2).
--      Manually imported bulletins (is_manual) therefore move the count too.
--   2. bulletin_versions: every content that was sent out (version 1 = first
--      publish, 2+ = each edit and resend), with who made it. Rows are only
--      added, never edited. No ON DELETE CASCADE: a bulletin that has
--      versions cannot be deleted.
--
-- Existing drafts stay valid: the new columns are NULL (is_manual = false).
--
-- Runs in one transaction: either everything is applied or nothing is.
-- Not re-runnable: a second run fails (columns already exist) and rolls back.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. bulletins: publishing columns
-- ---------------------------------------------------------------------------
ALTER TABLE bulletins
  ADD COLUMN bulletin_number integer
    CONSTRAINT chk_bulletins_number CHECK (bulletin_number >= 1),
  ADD COLUMN bulletin_year   smallint
    CONSTRAINT chk_bulletins_year CHECK (bulletin_year BETWEEN 2000 AND 2100),
  ADD COLUMN issued_at       timestamp,
  ADD COLUMN published_at    timestamp,
  ADD COLUMN is_manual       boolean NOT NULL DEFAULT false,
  ADD COLUMN docx_path       varchar(500),
  ADD COLUMN pdf_path        varchar(500),
  ADD CONSTRAINT chk_bulletins_published_fields CHECK (
    (status = 'PUBLISHED') = (bulletin_number IS NOT NULL
      AND bulletin_year IS NOT NULL
      AND issued_at IS NOT NULL
      AND published_at IS NOT NULL)),
  ADD CONSTRAINT uq_bulletins_org_year_number
    UNIQUE (organization_id, bulletin_year, bulletin_number);

-- ---------------------------------------------------------------------------
-- 2. bulletin_versions
-- ---------------------------------------------------------------------------
CREATE TABLE bulletin_versions (
  id           bigserial PRIMARY KEY,
  bulletin_id  bigint    NOT NULL
    CONSTRAINT fk_bulletin_versions_bulletin REFERENCES bulletins (id),
  version_no   integer   NOT NULL
    CONSTRAINT chk_bulletin_versions_version_no CHECK (version_no >= 1),
  field_values jsonb     NOT NULL
    CONSTRAINT chk_bulletin_versions_field_values
    CHECK (jsonb_typeof(field_values) = 'object'),
  edited_by    bigint    NOT NULL
    CONSTRAINT fk_bulletin_versions_edited_by REFERENCES users (id),
  created_at   timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_bulletin_versions_bulletin_version
    UNIQUE (bulletin_id, version_no)
);

COMMIT;
