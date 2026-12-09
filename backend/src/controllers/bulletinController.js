import {
  findActiveTemplate,
  findTemplateById,
} from "../services/bulletinTemplateService.js";
import { buildBulletinDocx } from "../services/bulletinDocxService.js";
import {
  convertDocxToPdf,
  PdfConversionError,
} from "../services/pdfService.js";
import {
  checkDraftFieldValues,
  checkDraftImages,
  createDraft,
  deleteUnusedImages,
  imageFileNames,
  deleteMyDraft,
  findMyDraft,
  listMyDrafts,
  toBulletinDTO,
  updateMyDraft,
} from "../services/bulletinService.js";
import {
  previewBulletinNumber,
  publishDraft,
  PublishError,
} from "../services/bulletinPublishService.js";

const isPositiveInteger = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0;
};

// POST /api/bulletins  body: { fieldValues }
// Create a draft for the caller, with the active template of their
// organization type. Organization and author come from the token.
export const createBulletinDraft = async (req, res) => {
  try {
    const template = await findActiveTemplate(req.user.organizationType);
    if (!template) {
      return res
        .status(404)
        .json({ message: "Chưa có mẫu bản tin cho loại đơn vị của bạn" });
    }

    // Created on the first autosave, so it must have content
    // (a mis-click on "Tạo bản tin" creates nothing)
    const fieldValues = req.body?.fieldValues;
    const error = checkDraftFieldValues(template.fields, fieldValues);
    if (error) {
      return res.status(400).json({ message: error });
    }
    if (Object.keys(fieldValues).length === 0) {
      return res
        .status(400)
        .json({ message: "Bản nháp phải có ít nhất một trường" });
    }
    const imageError = await checkDraftImages(
      template.fields,
      fieldValues,
      req.user.id,
    );
    if (imageError) {
      return res.status(400).json({ message: imageError });
    }

    const draft = await createDraft({
      templateId: template.id,
      organizationId: req.user.organizationId,
      authorId: req.user.id,
      fieldValues,
    });
    return res.status(201).json(toBulletinDTO(draft));
  } catch (error) {
    console.error("Lỗi khi gọi createBulletinDraft", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/drafts  The caller's own drafts
export const listBulletinDrafts = async (req, res) => {
  try {
    const drafts = await listMyDrafts(req.user.id);
    return res.status(200).json(drafts.map(toBulletinDTO));
  } catch (error) {
    console.error("Lỗi khi gọi listBulletinDrafts", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/:id  One of the caller's own drafts
// Someone else's draft gets 404 (not 403), so its existence is not revealed
export const getBulletinDraft = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isPositiveInteger(id)) {
      return res.status(400).json({ message: "id không hợp lệ" });
    }

    const draft = await findMyDraft(Number(id), req.user.id);
    if (!draft) {
      return res.status(404).json({ message: "Không tìm thấy bản nháp" });
    }
    return res.status(200).json(toBulletinDTO(draft));
  } catch (error) {
    console.error("Lỗi khi gọi getBulletinDraft", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// PATCH /api/bulletins/:id  body: { fieldValues }
// Replace the content of one of the caller's own drafts, checked against
// the template the draft was created with (not the current one).
export const updateBulletinDraft = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isPositiveInteger(id)) {
      return res.status(400).json({ message: "id không hợp lệ" });
    }
    const fieldValues = req.body?.fieldValues;
    if (fieldValues === undefined) {
      return res
        .status(400)
        .json({ message: "Thiếu nội dung bản tin (fieldValues)" });
    }

    const draft = await findMyDraft(Number(id), req.user.id);
    if (!draft) {
      return res.status(404).json({ message: "Không tìm thấy bản nháp" });
    }

    // template_id is a foreign key, so the template always exists
    const template = await findTemplateById(draft.template_id);
    const error =
      checkDraftFieldValues(template.fields, fieldValues) ||
      (await checkDraftImages(template.fields, fieldValues, req.user.id));
    if (error) {
      return res.status(400).json({ message: error });
    }

    const updated = await updateMyDraft(Number(id), req.user.id, fieldValues);
    // null if the draft was published or removed in the meantime
    if (!updated) {
      return res.status(404).json({ message: "Không tìm thấy bản nháp" });
    }

    // Image replaced or removed: delete the old file
    const kept = imageFileNames(template.fields, fieldValues);
    const dropped = imageFileNames(template.fields, draft.field_values).filter(
      (fileName) => !kept.includes(fileName),
    );
    await deleteUnusedImages(req.user.id, dropped);
    return res.status(200).json(toBulletinDTO(updated));
  } catch (error) {
    console.error("Lỗi khi gọi updateBulletinDraft", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// Word file of one of the caller's own drafts, for the docx and pdf routes.
// Returns { buffer, fileName }, or null after answering 400/404/409.
const buildMyDraftDocx = async (req, res) => {
  const { id } = req.params;
  if (!isPositiveInteger(id)) {
    res.status(400).json({ message: "id không hợp lệ" });
    return null;
  }
  const draft = await findMyDraft(Number(id), req.user.id);
  if (!draft) {
    res.status(404).json({ message: "Không tìm thấy bản nháp" });
    return null;
  }
  const template = await findTemplateById(draft.template_id);
  if (!template.docx_path) {
    res.status(409).json({ message: "Mẫu bản tin này chưa có file Word" });
    return null;
  }
  return buildBulletinDocx(draft, template);
};

// Answer for each way the PDF conversion can fail (spec "Khi server lỗi":
// the author can still download the Word file)
const PDF_ERRORS = {
  TIMEOUT: [504, "Chuyển sang PDF quá lâu, hãy thử lại hoặc tải file Word"],
  NOT_INSTALLED: [503, "Máy chủ chưa chuyển được sang PDF, hãy tải file Word"],
  FAILED: [502, "Không chuyển được sang PDF, hãy tải file Word"],
};

// GET /api/bulletins/:id/docx  One of the caller's own drafts as a Word file
// (fields not filled yet print "…"). Someone else's draft gets 404.
export const downloadBulletinDocx = async (req, res) => {
  try {
    const docx = await buildMyDraftDocx(req, res);
    if (!docx) return;
    const { buffer, fileName } = docx;
    res.set({
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      // fileName is built from fixed codes and digits only (ASCII)
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    });
    return res.status(200).send(buffer);
  } catch (error) {
    console.error("Lỗi khi gọi downloadBulletinDocx", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/:id/pdf  Same document as /docx, converted to PDF and
// shown in the browser ("Xem thử PDF"). Conversion errors: 502/503/504.
export const previewBulletinPdf = async (req, res) => {
  try {
    const docx = await buildMyDraftDocx(req, res);
    if (!docx) return;
    const pdf = await convertDocxToPdf(docx.buffer);
    const fileName = docx.fileName.replace(/\.docx$/, ".pdf");
    res.set({
      "Content-Type": "application/pdf",
      // fileName is built from fixed codes and digits only (ASCII)
      "Content-Disposition": `inline; filename="${fileName}"`,
      "Cache-Control": "no-store",
    });
    return res.status(200).send(pdf);
  } catch (error) {
    if (error instanceof PdfConversionError) {
      console.error("Lỗi khi chuyển bản tin sang PDF", error.message);
      const [status, message] = PDF_ERRORS[error.code];
      return res.status(status).json({ message });
    }
    console.error("Lỗi khi gọi previewBulletinPdf", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/next-number?year=2026  Number the caller's organization
// would give next in that year (form shows "300 (dự kiến)")
export const getNextBulletinNumber = async (req, res) => {
  try {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ message: "Năm không hợp lệ" });
    }
    const next = await previewBulletinNumber(req.user.organizationId, year);
    if (next === null) {
      return res.status(404).json({ message: "Không tìm thấy đơn vị" });
    }
    return res.status(200).json({ year, nextNumber: next });
  } catch (error) {
    console.error("Lỗi khi gọi getNextBulletinNumber", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// When publishing, a failed PDF conversion cancels the publish (chosen
// 08/12/2026): the bulletin stays a draft and can be published again
const PUBLISH_PDF_ERRORS = {
  TIMEOUT: [504, "Chưa ban hành được: chuyển sang PDF quá lâu, hãy bấm Ban hành lại"],
  NOT_INSTALLED: [503, "Chưa ban hành được: máy chủ chưa chuyển được sang PDF"],
  FAILED: [502, "Chưa ban hành được: không chuyển được sang PDF, hãy thử lại"],
};

// POST /api/bulletins/:id/publish  Publish one of the caller's own drafts.
// 200 { ...bulletin, warning }: warning is set when the issue time had
// already passed (still published). 400 with { errors } when the content is
// incomplete; someone else's draft (or one already published) gets 404.
export const publishBulletin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isPositiveInteger(id)) {
      return res.status(400).json({ message: "id không hợp lệ" });
    }
    const { bulletin, isLate } = await publishDraft(Number(id), req.user.id);
    return res.status(200).json({
      ...toBulletinDTO(bulletin),
      warning: isLate ? "Bản tin được ban hành sau giờ phát tin đã chọn" : null,
    });
  } catch (error) {
    if (error instanceof PublishError) {
      return res
        .status(error.status)
        .json({ message: error.message, ...error.details });
    }
    if (error instanceof PdfConversionError) {
      console.error("Lỗi khi chuyển bản tin sang PDF lúc ban hành", error.message);
      const [status, message] = PUBLISH_PDF_ERRORS[error.code];
      return res.status(status).json({ message });
    }
    // Unique violation: should not happen thanks to the lock, but never
    // give two bulletins one number
    if (error.code === "23505") {
      console.error("Trùng số khi ban hành bản tin", error.detail);
      return res
        .status(409)
        .json({ message: "Số bản tin vừa bị trùng, hãy bấm Ban hành lại" });
    }
    console.error("Lỗi khi gọi publishBulletin", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// DELETE /api/bulletins/:id  Delete one of the caller's own drafts
// Someone else's draft, or a published bulletin, gets 404 (nothing deleted)
export const deleteBulletinDraft = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isPositiveInteger(id)) {
      return res.status(400).json({ message: "id không hợp lệ" });
    }

    const deleted = await deleteMyDraft(Number(id), req.user.id);
    if (!deleted) {
      return res.status(404).json({ message: "Không tìm thấy bản nháp" });
    }

    // Its images go with it
    const template = await findTemplateById(deleted.template_id);
    await deleteUnusedImages(
      req.user.id,
      imageFileNames(template.fields, deleted.field_values),
    );
    return res.status(200).json({ message: "Đã xóa bản nháp" });
  } catch (error) {
    console.error("Lỗi khi gọi deleteBulletinDraft", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
