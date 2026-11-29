import poolApp from "../../libs/dbWebApp.js";

// Columns read back for a bulletin (fixed text, never user input)
const BULLETIN_COLUMNS = `id, template_id, organization_id, author_id, status,
  field_values, created_at, updated_at`;

/** Turn a bulletins row (snake_case) into the object sent to the client. */
export const toBulletinDTO = (row) => ({
  id: row.id,
  templateId: row.template_id,
  organizationId: row.organization_id,
  authorId: row.author_id,
  status: row.status,
  fieldValues: row.field_values,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

/** Insert a new draft and return the saved row. */
export const createDraft = async ({
  templateId,
  organizationId,
  authorId,
  fieldValues,
}) => {
  const result = await poolApp.query(
    `INSERT INTO bulletins (template_id, organization_id, author_id, field_values)
     VALUES ($1, $2, $3, $4)
     RETURNING ${BULLETIN_COLUMNS}`,
    [templateId, organizationId, authorId, JSON.stringify(fieldValues)],
  );
  return result.rows[0];
};

/**
 * Light check of a draft's fieldValues against the template's fields.
 * Drafts may be incomplete, so only the shape and the keys are checked here;
 * the full check (required, min/max, rules) runs when publishing.
 * Returns an error message for the client, or null when everything is OK.
 */
export const checkDraftFieldValues = (fields, fieldValues) => {
  if (
    fieldValues === null ||
    typeof fieldValues !== "object" ||
    Array.isArray(fieldValues)
  ) {
    return "Nội dung bản tin (fieldValues) phải là một object";
  }

  const fieldsByKey = new Map(fields.map((field) => [field.key, field]));
  for (const key of Object.keys(fieldValues)) {
    const field = fieldsByKey.get(key);
    if (!field) {
      return `Trường "${key}" không có trong mẫu bản tin`;
    }
    // Filled by the server (number, dates, signature...) unless marked editable
    if (field.autoFill && !field.editable) {
      return `Trường "${field.label}" do hệ thống tự điền, không được gửi lên`;
    }
  }
  return null;
};

/** The author's drafts, most recently edited first. */
export const listMyDrafts = async (authorId) => {
  const result = await poolApp.query(
    `SELECT ${BULLETIN_COLUMNS}
     FROM bulletins
     WHERE author_id = $1 AND status = 'DRAFT'
     ORDER BY updated_at DESC`,
    [authorId],
  );
  return result.rows;
};

/** One draft, only if it belongs to the author; null otherwise. */
export const findMyDraft = async (id, authorId) => {
  const result = await poolApp.query(
    `SELECT ${BULLETIN_COLUMNS}
     FROM bulletins
     WHERE id = $1 AND author_id = $2 AND status = 'DRAFT'`,
    [id, authorId],
  );
  return result.rows[0] ?? null;
};

/**
 * Replace the content of one of the author's drafts.
 * Returns the updated row, or null if it is not their draft (or not a draft).
 */
export const updateMyDraft = async (id, authorId, fieldValues) => {
  const result = await poolApp.query(
    `UPDATE bulletins
     SET field_values = $3, updated_at = CURRENT_TIMESTAMP
     WHERE id = $1 AND author_id = $2 AND status = 'DRAFT'
     RETURNING ${BULLETIN_COLUMNS}`,
    [id, authorId, JSON.stringify(fieldValues)],
  );
  return result.rows[0] ?? null;
};

/**
 * Delete one of the author's drafts.
 * Returns true if a row was deleted, false if it is not their draft.
 */
export const deleteMyDraft = async (id, authorId) => {
  const result = await poolApp.query(
    `DELETE FROM bulletins
     WHERE id = $1 AND author_id = $2 AND status = 'DRAFT'`,
    [id, authorId],
  );
  return result.rowCount > 0;
};
