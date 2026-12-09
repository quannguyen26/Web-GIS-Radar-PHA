import { resolveUploadPath } from "../middleware/uploadMiddleware.js";
import {
  findPublishedFile,
  listPublishedFilters,
  searchPublished,
} from "../services/publishedBulletinService.js";

const ORGANIZATION_TYPES = ["RADAR_STATION", "PROVINCIAL_STATION"];
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MAX_PAGE = 10000;

// A positive integer from a query/URL value, undefined when missing,
// null when present but wrong
const positiveIntOf = (value) => {
  if (value === undefined || value === "") return undefined;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

// "YYYY-MM-DD" that is a real day, undefined when missing, null when wrong
const dayOf = (value) => {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string" || !DAY_PATTERN.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const isReal =
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d;
  return isReal ? value : null;
};

// GET /api/bulletins/published?organizationId&organizationType&authorId
//   &from=YYYY-MM-DD&to=YYYY-MM-DD&page=1   (public, step 5.4)
export const listPublished = async (req, res) => {
  try {
    const q = req.query;
    const organizationId = positiveIntOf(q.organizationId);
    const authorId = positiveIntOf(q.authorId);
    // Missing page = 1; a wrong one (0, "abc") is refused below
    const pageValue = positiveIntOf(q.page);
    const page = pageValue === undefined ? 1 : pageValue;
    const from = dayOf(q.from);
    const to = dayOf(q.to);
    const organizationType = q.organizationType || undefined;

    if (organizationId === null) {
      return res.status(400).json({ message: "Đơn vị không hợp lệ" });
    }
    if (
      organizationType !== undefined &&
      !ORGANIZATION_TYPES.includes(organizationType)
    ) {
      return res.status(400).json({ message: "Loại đơn vị không hợp lệ" });
    }
    if (authorId === null) {
      return res.status(400).json({ message: "Người soạn không hợp lệ" });
    }
    if (from === null || to === null) {
      return res.status(400).json({ message: "Ngày không hợp lệ" });
    }
    if (from && to && from > to) {
      return res
        .status(400)
        .json({ message: "\"Từ ngày\" phải trước hoặc bằng \"Đến ngày\"" });
    }
    if (page === null || page > MAX_PAGE) {
      return res.status(400).json({ message: "Trang không hợp lệ" });
    }

    const result = await searchPublished(
      { organizationId, organizationType, authorId, from, to },
      page,
    );
    return res.status(200).json(result);
  } catch (error) {
    console.error("Lỗi khi gọi listPublished", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/published/filters  Choices for the filter boxes (public)
export const getPublishedFilters = async (req, res) => {
  try {
    return res.status(200).json(await listPublishedFilters());
  } catch (error) {
    console.error("Lỗi khi gọi getPublishedFilters", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// Send the saved PDF or Word file of a published bulletin
const sendPublishedFile = async (req, res, kind) => {
  const id = positiveIntOf(req.params.id);
  const file = id ? await findPublishedFile(id, kind) : null;
  if (!file) {
    return res.status(404).json({ message: "Không tìm thấy bản tin" });
  }
  const isPdf = kind === "pdf";
  res.set({
    "Content-Type": isPdf
      ? "application/pdf"
      : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    // The file name is built from fixed codes and digits only (ASCII)
    "Content-Disposition": `${isPdf ? "inline" : "attachment"}; filename="${file.fileName}"`,
    // Files are made again when a bulletin is edited and resent: check first
    "Cache-Control": "no-cache",
    // Public PDFs carry the author's signature: keep them out of search
    // engines (chosen 09/12/2026)
    "X-Robots-Tag": "noindex, nofollow",
  });
  return res.sendFile(resolveUploadPath(file.relativePath), (error) => {
    if (!error) return;
    console.error(`Lỗi khi gửi file ${kind} bản tin ${id}`, error);
    if (!res.headersSent) {
      res.set("Cache-Control", "no-store");
      res.status(404).json({ message: "Không tìm thấy file bản tin" });
    }
  });
};

// GET /api/bulletins/published/:id/pdf  Public (chosen 09/12/2026)
export const getPublishedPdf = async (req, res) => {
  try {
    return await sendPublishedFile(req, res, "pdf");
  } catch (error) {
    console.error("Lỗi khi gọi getPublishedPdf", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

// GET /api/bulletins/published/:id/docx  Logged-in users only (any role)
export const getPublishedDocx = async (req, res) => {
  try {
    return await sendPublishedFile(req, res, "docx");
  } catch (error) {
    console.error("Lỗi khi gọi getPublishedDocx", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
