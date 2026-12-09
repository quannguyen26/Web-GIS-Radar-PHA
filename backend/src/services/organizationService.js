import poolApp from "../../libs/dbWebApp.js";

/**
 * Bulletin start number of an organization (step 5.3):
 * { startYear, startNumber }, or null when the organization does not exist.
 * startYear is null while no start number was set (every year starts at 1).
 */
export const findBulletinStart = async (organizationId) => {
  const result = await poolApp.query(
    `SELECT bulletin_start_year, bulletin_start_number
     FROM organizations WHERE id = $1`,
    [organizationId],
  );
  const row = result.rows[0];
  if (!row) return null;
  return {
    startYear: row.bulletin_start_year,
    startNumber: row.bulletin_start_number,
  };
};

/**
 * Set the start number of a year (step 5.3): the next bulletin of that year
 * gets at least this number. Once the year has bulletins it may only jump
 * ahead: it must be above (largest number + 1), or it would change nothing
 * (chosen 09/12/2026); the numbers skipped stay unused.
 * Returns { result: "updated" | "notFound" | "tooLow", max }.
 * Locks the organization row like a publish does, so the two never cross.
 */
export const setBulletinStart = async (organizationId, year, startNumber) => {
  const client = await poolApp.connect();
  try {
    await client.query("BEGIN");
    const org = await client.query(
      `SELECT id FROM organizations WHERE id = $1 FOR UPDATE`,
      [organizationId],
    );
    if (org.rowCount === 0) {
      await client.query("ROLLBACK");
      return { result: "notFound" };
    }
    const last = await client.query(
      `SELECT MAX(bulletin_number) AS max FROM bulletins
       WHERE organization_id = $1 AND bulletin_year = $2`,
      [organizationId, year],
    );
    const max = last.rows[0].max;
    if (max !== null && startNumber <= max + 1) {
      await client.query("ROLLBACK");
      return { result: "tooLow", max };
    }
    await client.query(
      `UPDATE organizations
       SET bulletin_start_year = $2, bulletin_start_number = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [organizationId, year, startNumber],
    );
    await client.query("COMMIT");
    return { result: "updated" };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
