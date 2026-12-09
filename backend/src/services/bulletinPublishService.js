// Publishing a bulletin (step 5.2): full checks, number, issue time,
// docx/pdf, all inside one transaction (spec "Ban hành").
import path from "node:path";
import { access, mkdir, rm, writeFile } from "node:fs/promises";
import poolApp from "../../libs/dbWebApp.js";
import { resolveUploadPath } from "../middleware/uploadMiddleware.js";
import { cleanForPublish, findPublishErrors } from "./bulletinCheckService.js";
import {
  buildBulletinDocx,
  findDocumentContext,
} from "./bulletinDocxService.js";
import { BULLETIN_COLUMNS, checkDraftImages } from "./bulletinService.js";
import { findTemplateById } from "./bulletinTemplateService.js";
import { issueAndImageTimes, issueDateOf } from "./bulletinTextService.js";
import { convertDocxToPdf } from "./pdfService.js";

/** A refusal to publish, answered to the client with this status. */
export class PublishError extends Error {
  constructor(status, message, details = {}) {
    super(message);
    this.name = "PublishError";
    this.status = status;
    this.details = details; // extra JSON fields, e.g. { errors: [...] }
  }
}

// Lowest number a year may give: the organization's start number in its
// own year (bulletin_start_year, step 5.3), 1 in every other year. It may
// be above numbers already given, to jump ahead (chosen 09/12/2026).
const START_NUMBER_SQL = `CASE WHEN bulletin_start_year = $2
  THEN bulletin_start_number ELSE 1 END`;

/**
 * Next bulletin number of an organization for a year (steps 5.1, 5.3):
 * the larger of (largest number given that year + 1) and the year's start
 * number. client: a pool client inside a transaction.
 */
export const nextBulletinNumber = async (client, organizationId, year) => {
  // Lock the organization row until COMMIT/ROLLBACK: a second publish of
  // the same organization waits here until the first one has finished
  const org = await client.query(
    `SELECT ${START_NUMBER_SQL} AS start FROM organizations
     WHERE id = $1 FOR UPDATE`,
    [organizationId, year],
  );
  if (org.rowCount === 0) return null;

  const last = await client.query(
    `SELECT MAX(bulletin_number) AS max FROM bulletins
     WHERE organization_id = $1 AND bulletin_year = $2`,
    [organizationId, year],
  );
  const max = last.rows[0].max;
  return Math.max(max === null ? 1 : max + 1, org.rows[0].start);
};

// Vietnam time is UTC+7 all year (no daylight saving)
const VIETNAM_OFFSET_HOURS = 7;

// Issue time may differ from the click by at most this much, either way
// (chosen 09/12/2026): catches a mistyped image date, keeps bulletins fresh
const MAX_ISSUE_GAP_MINUTES = 20;

/**
 * Issue moment of a bulletin from its issue time ("HH:mm") and image time
 * ("YYYY-MM-DDTHH:mm"), both in Vietnam time. Returns { issuedAt, year }:
 * issuedAt is a Date (stored as UTC), year is the issue day's year in
 * Vietnam (the year of the number). null while either value is incomplete.
 */
export const issueMomentOf = (issueTime, imageTime) => {
  const date = issueDateOf(issueTime, imageTime);
  if (!date) return null;
  const [hour, minute] = issueTime.split(":").map(Number);
  const issuedAt = new Date(
    Date.UTC(date.year, date.month - 1, date.day, hour - VIETNAM_OFFSET_HOURS, minute),
  );
  return { issuedAt, year: date.year };
};

/**
 * Number the next bulletin of an organization would get in a year, shown
 * on the form as "300 (dự kiến)". No lock: it must not wait for a publish
 * in progress, and the real number is only given by publishDraft.
 */
export const previewBulletinNumber = async (organizationId, year) => {
  const result = await poolApp.query(
    `SELECT GREATEST(
       COALESCE((SELECT MAX(bulletin_number) + 1 FROM bulletins
                 WHERE organization_id = $1 AND bulletin_year = $2), 1),
       ${START_NUMBER_SQL}) AS next
     FROM organizations WHERE id = $1`,
    [organizationId, year],
  );
  return result.rows[0]?.next ?? null;
};

// Published files live in <uploadDir>/bulletins/<bulletin id>/ (one folder
// per bulletin, so two bulletins with the same file name never clash)
const bulletinFolder = (bulletinId) =>
  path.posix.join("bulletins", String(bulletinId));

// True when the author's account has a signature file on disk
const hasSignature = async (signaturePath) => {
  if (!signaturePath) return false;
  try {
    await access(resolveUploadPath(signaturePath));
    return true;
  } catch {
    return false;
  }
};

/**
 * Publish one of the author's drafts (spec "Ban hành", step 5.2), all in
 * one transaction: lock the draft, check everything, give the number, build
 * docx and pdf, save the files, mark it PUBLISHED, write version 1.
 * Any failure (PDF conversion included) rolls everything back: the bulletin
 * stays a draft and the number is not used (chosen 08/12/2026).
 * Returns { bulletin (row), isLate }: isLate when the issue time had already
 * passed at the click (only a warning, chosen 01/12/2026).
 * Throws PublishError (400/404/409), PdfConversionError, or other errors.
 */
export const publishDraft = async (bulletinId, authorId) => {
  const clickedAt = new Date();
  const client = await poolApp.connect();
  let folder = null; // set once files may have been written
  try {
    await client.query("BEGIN");

    // Lock the draft: a second click or tab waits here, then finds it
    // published (404); autosave of this draft waits too
    const draftResult = await client.query(
      `SELECT ${BULLETIN_COLUMNS} FROM bulletins
       WHERE id = $1 AND author_id = $2 AND status = 'DRAFT'
       FOR UPDATE`,
      [bulletinId, authorId],
    );
    const draft = draftResult.rows[0];
    if (!draft) throw new PublishError(404, "Không tìm thấy bản nháp");

    const template = await findTemplateById(draft.template_id);
    if (!template.docx_path) {
      throw new PublishError(409, "Mẫu bản tin này chưa có file Word");
    }
    const fields = template.fields;

    // Full check of the content as it will be published
    const values = cleanForPublish(fields, draft.field_values);
    const errors = findPublishErrors(fields, values);
    if (errors.length > 0) {
      const first = errors[0];
      throw new PublishError(400, `${first.label}: ${first.message}`, {
        errors,
      });
    }
    const imageError = await checkDraftImages(fields, values, authorId);
    if (imageError) throw new PublishError(400, imageError);

    const context = await findDocumentContext(draft.organization_id, authorId);
    if (!(await hasSignature(context?.signature_path))) {
      throw new PublishError(
        400,
        "Tài khoản chưa có ảnh chữ ký, hãy tải chữ ký lên trước khi ban hành",
      );
    }

    // Issue moment and number (locks the organization until the end)
    const { issueTime, imageTime } = issueAndImageTimes(fields, values);
    const { issuedAt, year } = issueMomentOf(issueTime, imageTime);
    const gapMinutes = Math.abs(issuedAt - clickedAt) / 60000;
    if (gapMinutes > MAX_ISSUE_GAP_MINUTES) {
      throw new PublishError(
        400,
        `Giờ phát tin phải cách giờ hiện tại không quá ${MAX_ISSUE_GAP_MINUTES} phút, hãy kiểm tra lại Giờ ảnh và Giờ phát tin`,
      );
    }
    const number = await nextBulletinNumber(
      client,
      draft.organization_id,
      year,
    );
    if (number === null) throw new PublishError(404, "Không tìm thấy đơn vị");

    // docx with the real number, then pdf (may take up to 60 s)
    const published = { ...draft, field_values: values, bulletin_number: number };
    const docx = await buildBulletinDocx(published, template);
    const pdf = await convertDocxToPdf(docx.buffer);

    folder = bulletinFolder(draft.id);
    const docxPath = path.posix.join(folder, docx.fileName);
    const pdfPath = docxPath.replace(/\.docx$/, ".pdf");
    await mkdir(resolveUploadPath(folder), { recursive: true });
    await writeFile(resolveUploadPath(docxPath), docx.buffer);
    await writeFile(resolveUploadPath(pdfPath), pdf);

    const updated = await client.query(
      `UPDATE bulletins
       SET status = 'PUBLISHED', field_values = $2, bulletin_number = $3,
           bulletin_year = $4, issued_at = $5,
           published_at = CURRENT_TIMESTAMP, docx_path = $6, pdf_path = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING ${BULLETIN_COLUMNS}`,
      [
        draft.id,
        JSON.stringify(values),
        number,
        year,
        // As a UTC string: pg would send a Date in the server's local time,
        // and a "timestamp" column drops the offset
        issuedAt.toISOString(),
        docxPath,
        pdfPath,
      ],
    );
    await client.query(
      `INSERT INTO bulletin_versions (bulletin_id, version_no, field_values, edited_by)
       VALUES ($1, 1, $2, $3)`,
      [draft.id, JSON.stringify(values), authorId],
    );

    await client.query("COMMIT");
    return { bulletin: updated.rows[0], isLate: issuedAt < clickedAt };
  } catch (error) {
    await client.query("ROLLBACK").catch((rollbackError) =>
      console.error("Lỗi khi ROLLBACK ban hành bản tin", rollbackError),
    );
    // Files of a publish that did not happen must not stay behind
    if (folder) {
      await rm(resolveUploadPath(folder), { recursive: true, force: true })
        .catch((rmError) =>
          console.error("Lỗi khi xóa file của lần ban hành hỏng", rmError),
        );
    }
    throw error;
  } finally {
    client.release();
  }
};
