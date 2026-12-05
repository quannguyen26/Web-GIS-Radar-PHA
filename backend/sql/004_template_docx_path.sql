-- =============================================================================
-- 004_template_docx_path.sql
-- Bulletins feature, step 4.3 (2026-12-05).
-- Target database: the app DB (DB_APP_NAME, e.g. webgis_app). NOT the Geo DB.
--
-- What it does: data only, no change to the table structure.
--   Points every version of the radar station template at its Word file
--   (backend/templates/radar-station/template.docx, path relative to the
--   backend folder). The column docx_path already exists since 003.
--   New versions loaded with scripts/load-template.mjs get it automatically,
--   so 000_create_webgis_app.sql needs no change.
--
-- Safe to run again: it sets the same value.
-- =============================================================================

BEGIN;

UPDATE bulletin_templates
SET docx_path = 'templates/radar-station/template.docx'
WHERE code = 'RADAR_STATION_STORM';

COMMIT;
