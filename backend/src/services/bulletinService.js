import poolApp from "../../libs/dbWebApp.js";
import {
  deleteImage,
  imageExists,
  imagePath,
  isSavedImageName,
} from "../middleware/uploadMiddleware.js";

// Height of a bulletin image in mm (frontend BulletinPreview): at least 6 cm,
// at most what keeps the 11.5 x 9.9 ratio inside the 165 mm text width
const IMAGE_HEIGHT_MM = { min: 60, max: 142 };

/**
 * Shape check of an image field value: null (no image yet) or
 * { fileName, heightMm }. Returns an error message, or null when it is OK.
 */
const checkImageValue = (field, value) => {
  if (value === null) return null;
  const isObject = typeof value === "object" && !Array.isArray(value);
  const keys = isObject ? Object.keys(value).sort().join(",") : "";
  if (
    keys !== "fileName,heightMm" ||
    !isSavedImageName(value.fileName) ||
    !Number.isInteger(value.heightMm) ||
    value.heightMm < IMAGE_HEIGHT_MM.min ||
    value.heightMm > IMAGE_HEIGHT_MM.max
  ) {
    return `Trường "${field.label}" không hợp lệ`;
  }
  return null;
};

/** File names of the images a draft's fieldValues point to. */
export const imageFileNames = (fields, fieldValues) =>
  fields
    .filter((field) => field.type === "image")
    .map((field) => fieldValues?.[field.key]?.fileName)
    .filter(isSavedImageName);

/**
 * Every image of the draft must be a file the author uploaded (their own
 * folder). Returns an error message, or null when all are there.
 */
export const checkDraftImages = async (fields, fieldValues, authorId) => {
  for (const fileName of imageFileNames(fields, fieldValues)) {
    if (!(await imageExists("radar-images", authorId, fileName))) {
      return "Không tìm thấy ảnh ra đa đã tải lên, hãy chọn lại ảnh";
    }
  }
  return null;
};

/**
 * Delete the author's image files that are no longer used (after a draft
 * changed its image or was deleted). Errors are only logged: the draft is
 * already saved, a file left behind does no harm.
 */
export const deleteUnusedImages = async (authorId, fileNames) => {
  for (const fileName of fileNames) {
    await deleteImage(imagePath("radar-images", authorId, fileName)).catch(
      (error) => console.error("Lỗi khi xóa ảnh ra đa cũ", error),
    );
  }
};

// Columns read back for a bulletin (fixed text, never user input)
export const BULLETIN_COLUMNS = `id, template_id, organization_id, author_id,
  status, field_values, created_at, updated_at, bulletin_number,
  bulletin_year, issued_at, published_at, is_manual, docx_path, pdf_path`;

/**
 * Turn a bulletins row (snake_case) into the object sent to the client.
 * docx_path / pdf_path stay on the server (files are sent by their routes).
 */
export const toBulletinDTO = (row) => ({
  id: row.id,
  templateId: row.template_id,
  organizationId: row.organization_id,
  authorId: row.author_id,
  status: row.status,
  fieldValues: row.field_values,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  bulletinNumber: row.bulletin_number,
  bulletinYear: row.bulletin_year,
  issuedAt: row.issued_at,
  publishedAt: row.published_at,
  isManual: row.is_manual,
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
    if (field.type === "image") {
      const error = checkImageValue(field, fieldValues[key]);
      if (error) return error;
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
 * Returns the deleted row (to clean up its images), or null if it is not
 * their draft.
 */
export const deleteMyDraft = async (id, authorId) => {
  const result = await poolApp.query(
    `DELETE FROM bulletins
     WHERE id = $1 AND author_id = $2 AND status = 'DRAFT'
     RETURNING ${BULLETIN_COLUMNS}`,
    [id, authorId],
  );
  return result.rows[0] ?? null;
};
