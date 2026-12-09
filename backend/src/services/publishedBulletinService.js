import path from "node:path";
import poolApp from "../../libs/dbWebApp.js";

// Published bulletins, read by everyone (step 5.4, spec section 8): only
// PUBLISHED rows, and of the author only the name (spec "Thông tin công khai").

export const PAGE_SIZE = 20; // chosen 09/12/2026, newest first

// Vietnam time is UTC+7 all year; issued_at is stored as UTC
const VIETNAM_OFFSET_MS = 7 * 3600 * 1000;

// UTC moment ("YYYY-MM-DD HH:mm:ss") of 00:00 in Vietnam on a "YYYY-MM-DD"
// day, plus some days
const vietnamMidnight = (day, plusDays = 0) => {
  const [y, m, d] = day.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + plusDays) - VIETNAM_OFFSET_MS;
  return new Date(utc).toISOString().slice(0, 19).replace("T", " ");
};

/**
 * WHERE clause and parameters for the filters (all optional):
 * { organizationId, organizationType, authorId, from, to } where from/to are
 * issue days "YYYY-MM-DD" in Vietnam time, both included. Values are always
 * sent as $n parameters; only fixed text is joined into the SQL.
 */
const buildWhere = (filters) => {
  const conditions = ["b.status = 'PUBLISHED'"];
  const params = [];
  const add = (sql, value) => {
    params.push(value);
    conditions.push(sql.replace("?", `$${params.length}`));
  };
  if (filters.organizationId) add("b.organization_id = ?", filters.organizationId);
  if (filters.organizationType) {
    add("o.organization_type = ?", filters.organizationType);
  }
  if (filters.authorId) add("b.author_id = ?", filters.authorId);
  if (filters.from) add("b.issued_at >= ?", vietnamMidnight(filters.from));
  if (filters.to) add("b.issued_at < ?", vietnamMidnight(filters.to, 1));
  return { where: conditions.join(" AND "), params };
};

const FROM_PUBLISHED = `FROM bulletins b
  JOIN organizations o ON o.id = b.organization_id
  JOIN users u ON u.id = b.author_id`;

// One list row as sent to clients
const toListItem = (row) => ({
  id: row.id,
  bulletinNumber: row.bulletin_number,
  bulletinYear: row.bulletin_year,
  docSymbol: row.doc_symbol,
  title: row.title,
  provinces: Array.isArray(row.provinces) ? row.provinces : [],
  issuedAt: row.issued_at,
  isManual: row.is_manual,
  organization: {
    id: row.organization_id,
    name: row.organization_name,
    organizationType: row.organization_type,
  },
  author: { id: row.author_id, fullName: row.author_name },
});

/**
 * One page of published bulletins, newest issue time first.
 * Returns { items, total, page, pageSize }.
 */
export const searchPublished = async (filters, page) => {
  const { where, params } = buildWhere(filters);
  const count = await poolApp.query(
    `SELECT COUNT(*)::int AS total ${FROM_PUBLISHED} WHERE ${where}`,
    params,
  );
  const rows = await poolApp.query(
    `SELECT b.id, b.bulletin_number, b.bulletin_year, b.issued_at,
       b.is_manual, b.field_values->>'title' AS title,
       b.field_values->'provinces' AS provinces,
       o.id AS organization_id, o.name AS organization_name,
       o.organization_type, o.doc_symbol,
       u.id AS author_id, u.full_name AS author_name
     ${FROM_PUBLISHED}
     WHERE ${where}
     ORDER BY b.issued_at DESC, b.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, PAGE_SIZE, (page - 1) * PAGE_SIZE],
  );
  return {
    items: rows.rows.map(toListItem),
    total: count.rows[0].total,
    page,
    pageSize: PAGE_SIZE,
  };
};

/**
 * Choices for the filter boxes: organizations and authors that have at least
 * one published bulletin (names only).
 */
export const listPublishedFilters = async () => {
  const organizations = await poolApp.query(
    `SELECT DISTINCT o.id, o.name, o.organization_type
     FROM bulletins b JOIN organizations o ON o.id = b.organization_id
     WHERE b.status = 'PUBLISHED' ORDER BY o.name`,
  );
  const authors = await poolApp.query(
    `SELECT DISTINCT u.id, u.full_name, b.organization_id
     FROM bulletins b JOIN users u ON u.id = b.author_id
     WHERE b.status = 'PUBLISHED' ORDER BY u.full_name`,
  );
  return {
    organizations: organizations.rows.map((r) => ({
      id: r.id,
      name: r.name,
      organizationType: r.organization_type,
    })),
    authors: authors.rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      organizationId: r.organization_id,
    })),
  };
};

/**
 * Saved file of a published bulletin: kind "pdf" or "docx".
 * Returns { relativePath, fileName } or null (not published, no file).
 */
export const findPublishedFile = async (bulletinId, kind) => {
  const column = kind === "pdf" ? "pdf_path" : "docx_path"; // fixed names only
  const result = await poolApp.query(
    `SELECT ${column} AS file_path FROM bulletins
     WHERE id = $1 AND status = 'PUBLISHED'`,
    [bulletinId],
  );
  const relativePath = result.rows[0]?.file_path;
  if (!relativePath) return null;
  return { relativePath, fileName: path.posix.basename(relativePath) };
};
