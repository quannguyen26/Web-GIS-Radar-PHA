-- =============================================================================
-- 000_create_webgis_app.sql
-- FULL, CURRENT schema of the app database (DB_APP_NAME = webgis_app):
-- every table, constraint and index, plus the lookup data (roles, titles,
-- organizations). Use it to build an EMPTY database from scratch.
--
-- RULE: whenever a new table/column/constraint is added (in a numbered file
-- 001, 002, ...), the same change is ALSO written here, so this file always
-- matches the latest structure. Last synced with: 006 (2026-12-09).
--
-- Which file to run?
--   * Brand-new empty database  -> run ONLY this file (it already contains
--                                  everything from 001, 002, ...).
--   * Existing database         -> run the numbered files it has not had yet
--                                  (001, 002, ...), never this file.
--
-- Not included: user accounts (password hashes are never stored in git) and
-- sessions. See "First System Admin" at the end of the file.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Step 1 (run separately, connected to the "postgres" database).
-- CREATE DATABASE cannot run inside a transaction, so it is kept commented.
-- Replace <db_user> with the DB_USER from backend/.env.
-- ---------------------------------------------------------------------------
-- CREATE DATABASE webgis_app
--   OWNER <db_user>
--   ENCODING 'UTF8'
--   LC_COLLATE 'en_US.UTF-8'
--   LC_CTYPE 'en_US.UTF-8'
--   TEMPLATE template0;

-- ---------------------------------------------------------------------------
-- Step 2: connect to webgis_app and run everything below.
-- ---------------------------------------------------------------------------
BEGIN;

-- ===== roles: what a user is allowed to do ==================================
CREATE TABLE roles (
  id          serial       PRIMARY KEY,
  code        varchar(50)  NOT NULL UNIQUE,
  name        varchar(100) NOT NULL,
  description text
);

-- ===== titles: job title of a user ==========================================
CREATE TABLE titles (
  id          serial       PRIMARY KEY,
  code        varchar(50)  NOT NULL UNIQUE,
  name        varchar(100) NOT NULL,
  description text,
  -- Added in 002: the only organization type this title fits
  -- (NULL = every type). Checked by the backend when saving a user.
  organization_type varchar(50)
    CONSTRAINT chk_titles_organization_type
    CHECK (organization_type IN ('RADAR_STATION', 'PROVINCIAL_STATION'))
);

-- ===== organizations: radar station / provincial station ====================
CREATE TABLE organizations (
  id                     serial       PRIMARY KEY,
  code                   varchar(50)  NOT NULL UNIQUE,
  name                   varchar(255) NOT NULL,
  organization_type      varchar(50)  NOT NULL
    CONSTRAINT organizations_organization_type_check
    CHECK (organization_type IN ('RADAR_STATION', 'PROVINCIAL_STATION')),
  province               varchar(100),
  address                text,
  active                 boolean      NOT NULL DEFAULT true,
  created_at             timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Added in 001 (Bulletins):
  -- 4-char prefix of bulletin file names, e.g. PDIN_DONG_20260928_01h20.docx
  file_code              varchar(4)
    CONSTRAINT organizations_file_code_key UNIQUE
    CONSTRAINT chk_organizations_file_code CHECK (file_code ~ '^[A-Z0-9]{4}$'),
  -- Document symbol in the bulletin number / mail subject, e.g. RĐPĐ-913
  doc_symbol             varchar(20),
  -- Place name written before the date, e.g. "Pha Đin, ngày ..."
  place_name             varchar(100),
  -- Number of the first bulletin of bulletin_start_year (set by the
  -- organization's Admin); every other year starts at 1 (006)
  bulletin_start_number  integer      NOT NULL DEFAULT 1
    CONSTRAINT chk_organizations_bulletin_start_number
    CHECK (bulletin_start_number >= 1),
  bulletin_start_year    smallint
    CONSTRAINT chk_organizations_bulletin_start_year
    CHECK (bulletin_start_year BETWEEN 2000 AND 2100),
  -- Gmail account used to send bulletins
  gmail_address          varchar(255),
  -- Gmail app password, ENCRYPTED by the backend (never plain text)
  gmail_app_password_enc text,
  -- Fixed list of recipient email addresses
  email_recipients       text[]       NOT NULL DEFAULT '{}',
  -- A start number other than 1 must name its year (006)
  CONSTRAINT chk_organizations_bulletin_start_pair
    CHECK (bulletin_start_year IS NOT NULL OR bulletin_start_number = 1)
);

-- ===== users ================================================================
CREATE TABLE users (
  id              bigserial    PRIMARY KEY,
  username        varchar(100) NOT NULL UNIQUE,
  password_hash   varchar(255) NOT NULL,
  full_name       varchar(255) NOT NULL,
  email           varchar(255),
  phone           varchar(30),
  title_id        integer      NOT NULL
    CONSTRAINT fk_users_title REFERENCES titles (id),
  role_id         integer      NOT NULL
    CONSTRAINT fk_users_role REFERENCES roles (id),
  -- NULL only for SYSTEM_ADMIN (see chk_users_organization_by_role, from 001)
  organization_id integer
    CONSTRAINT fk_users_organization REFERENCES organizations (id),
  active          boolean      NOT NULL DEFAULT true,
  last_login      timestamp,
  created_at      timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Added in 001: path of the signature PNG on the server disk (NULL = none)
  signature_path  varchar(500),
  -- role_id = 1 is SYSTEM_ADMIN: SYSTEM_ADMIN <=> no organization
  CONSTRAINT chk_users_organization_by_role
    CHECK ((role_id = 1) = (organization_id IS NULL))
);

-- ===== sessions: refresh tokens (one row per login) =========================
-- Note: user_id is integer while users.id is bigint (kept as in production).
CREATE TABLE sessions (
  id            serial    PRIMARY KEY,
  user_id       integer   NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  refresh_token text      NOT NULL UNIQUE,
  expires_at    timestamp NOT NULL,
  created_at    timestamp DEFAULT CURRENT_TIMESTAMP,
  updated_at    timestamp DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_sessions_user_id ON sessions (user_id);

-- ===== bulletin_templates (added in 003) =====================================
-- One row per template VERSION; rows are never edited. "fields" is the
-- "fields" array of backend/templates/<type>/fields.json, loaded with
-- scripts/load-template.mjs (see the end of this file).
CREATE TABLE bulletin_templates (
  id                serial       PRIMARY KEY,
  code              varchar(50)  NOT NULL,
  version           integer      NOT NULL
    CONSTRAINT chk_bulletin_templates_version CHECK (version >= 1),
  name              varchar(255) NOT NULL,
  organization_type varchar(50)  NOT NULL
    CONSTRAINT chk_bulletin_templates_organization_type
    CHECK (organization_type IN ('RADAR_STATION', 'PROVINCIAL_STATION')),
  fields            jsonb        NOT NULL
    CONSTRAINT chk_bulletin_templates_fields CHECK (jsonb_typeof(fields) = 'array'),
  docx_path         varchar(500),
  active            boolean      NOT NULL DEFAULT true,
  created_at        timestamp    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_bulletin_templates_code_version UNIQUE (code, version)
);
-- At most one active template per organization type
CREATE UNIQUE INDEX uq_bulletin_templates_active_type
  ON bulletin_templates (organization_type) WHERE active;

-- ===== bulletins (added in 003; publishing columns added in 005) =============
CREATE TABLE bulletins (
  id              bigserial   PRIMARY KEY,
  template_id     integer     NOT NULL
    CONSTRAINT fk_bulletins_template REFERENCES bulletin_templates (id),
  organization_id integer     NOT NULL
    CONSTRAINT fk_bulletins_organization REFERENCES organizations (id),
  author_id       bigint      NOT NULL
    CONSTRAINT fk_bulletins_author REFERENCES users (id),
  status          varchar(20) NOT NULL DEFAULT 'DRAFT'
    CONSTRAINT chk_bulletins_status CHECK (status IN ('DRAFT', 'PUBLISHED')),
  -- Values typed by the author, keyed by the field "key" of the template
  field_values    jsonb       NOT NULL DEFAULT '{}'
    CONSTRAINT chk_bulletins_field_values CHECK (jsonb_typeof(field_values) = 'object'),
  created_at      timestamp   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      timestamp   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Added in 005: set when published (NULL while DRAFT)
  bulletin_number integer
    CONSTRAINT chk_bulletins_number CHECK (bulletin_number >= 1),
  -- Year of the number, from the issue date in Vietnam time
  bulletin_year   smallint
    CONSTRAINT chk_bulletins_year CHECK (bulletin_year BETWEEN 2000 AND 2100),
  -- Issue time {24}, {25} (UTC) and the moment it was published (UTC)
  issued_at       timestamp,
  published_at    timestamp,
  -- Made by hand while the server was down, imported afterwards
  is_manual       boolean     NOT NULL DEFAULT false,
  -- Generated (or, if is_manual, uploaded) files on the server disk
  docx_path       varchar(500),
  pdf_path        varchar(500),
  -- PUBLISHED <=> number, year, issued_at and published_at are all set
  CONSTRAINT chk_bulletins_published_fields CHECK (
    (status = 'PUBLISHED') = (bulletin_number IS NOT NULL
      AND bulletin_year IS NOT NULL
      AND issued_at IS NOT NULL
      AND published_at IS NOT NULL)),
  -- No separate counter table: next number = max + 1 per organization and
  -- year (or organizations.bulletin_start_number), see 005
  CONSTRAINT uq_bulletins_org_year_number
    UNIQUE (organization_id, bulletin_year, bulletin_number)
);
-- "My drafts": WHERE author_id = $1 AND status = 'DRAFT'
CREATE INDEX idx_bulletins_author_status ON bulletins (author_id, status);

-- ===== bulletin_versions (added in 005) ======================================
-- Every content that was sent out: 1 = first publish, 2+ = each edit and
-- resend. Rows are only added. No ON DELETE CASCADE: a bulletin with
-- versions cannot be deleted.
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

-- ===== Lookup data ===========================================================
-- Ids are written explicitly because the code relies on them
-- (e.g. role_id = 1 is SYSTEM_ADMIN in chk_users_organization_by_role).
INSERT INTO roles (id, code, name, description) VALUES
  (1, 'SYSTEM_ADMIN', 'System Admin', 'Quản trị hệ thống'),
  (2, 'ADMIN',        'Admin',        'Quản trị người dùng và bản tin'),
  (3, 'USER',         'User',         'Người tạo và quản lý bản tin');

INSERT INTO titles (id, code, name, description, organization_type) VALUES
  (1, 'QTV', 'Quan trắc viên', 'Observer',   'RADAR_STATION'),
  (2, 'DBV', 'Dự báo viên',    'Forecaster', 'PROVINCIAL_STATION');

INSERT INTO organizations
  (id, code, name, organization_type, province, file_code, doc_symbol, place_name)
VALUES
  (1, 'RDPD', 'Trạm Ra đa thời tiết Pha Đin', 'RADAR_STATION', 'Điện Biên',
   'PDIN', 'RĐPĐ', 'Pha Đin'),
  (2, 'SOLA', 'Đài Khí tượng Thủy văn tỉnh Sơn La', 'PROVINCIAL_STATION', 'Sơn La',
   'SOLA', NULL, NULL);

-- Explicit ids do not move the sequences: move them past the inserted rows.
SELECT setval('roles_id_seq',         (SELECT max(id) FROM roles));
SELECT setval('titles_id_seq',        (SELECT max(id) FROM titles));
SELECT setval('organizations_id_seq', (SELECT max(id) FROM organizations));

COMMIT;

-- =============================================================================
-- First System Admin (manual, once)
-- /api/auth/signup requires a logged-in user, so the very first account must
-- be inserted by hand. Generate a bcrypt hash in the backend folder:
--   node -e "import('bcrypt').then(b => b.default.hash(process.argv[1], 10).then(console.log))" "<password>"
-- then (never commit the real hash or password):
--
-- INSERT INTO users (username, password_hash, full_name, title_id, role_id, organization_id)
-- VALUES ('<username>', '<bcrypt hash>', '<full name>', 1, 1, NULL);
-- =============================================================================

-- =============================================================================
-- Bulletin templates (after this file, once)
-- Template rows are loaded from the JSON files in the repo, not written here.
-- From the backend folder:
--   node scripts/load-template.mjs templates/radar-station/fields.json
-- =============================================================================
