import poolApp from "../../libs/dbWebApp.js";

// Columns read back for a template (docx_path stays on the server: the
// controller's DTO leaves it out)
const TEMPLATE_COLUMNS = "id, code, version, name, organization_type, fields, docx_path";

/** The active template for an organization type, or null if there is none. */
export const findActiveTemplate = async (organizationType) => {
  const result = await poolApp.query(
    `SELECT ${TEMPLATE_COLUMNS}
     FROM bulletin_templates
     WHERE organization_type = $1 AND active`,
    [organizationType],
  );
  return result.rows[0] ?? null;
};

/** A template by id (any version, active or not), or null. */
export const findTemplateById = async (id) => {
  const result = await poolApp.query(
    `SELECT ${TEMPLATE_COLUMNS}
     FROM bulletin_templates
     WHERE id = $1`,
    [id],
  );
  return result.rows[0] ?? null;
};
