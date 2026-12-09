import express from "express";
import {
  createBulletinDraft,
  deleteBulletinDraft,
  downloadBulletinDocx,
  getBulletinDraft,
  getNextBulletinNumber,
  listBulletinDrafts,
  previewBulletinPdf,
  publishBulletin,
  updateBulletinDraft,
} from "../controllers/bulletinController.js";
import { requireRole } from "../middleware/authMiddleware.js";

// Mounted at /api/bulletins behind protectedRoute (see server.js)
const router = express.Router();

// Composing bulletins: ADMIN and USER only (SYSTEM_ADMIN has no organization)
const authorsOnly = requireRole("ADMIN", "USER");

router.post("/", authorsOnly, createBulletinDraft);
// "/drafts" and "/next-number" must stay before "/:id", or Express would
// read them as an id
router.get("/drafts", authorsOnly, listBulletinDrafts);
router.get("/next-number", authorsOnly, getNextBulletinNumber);
router.get("/:id", authorsOnly, getBulletinDraft);
router.get("/:id/docx", authorsOnly, downloadBulletinDocx);
router.get("/:id/pdf", authorsOnly, previewBulletinPdf);
router.post("/:id/publish", authorsOnly, publishBulletin);
router.patch("/:id", authorsOnly, updateBulletinDraft);
router.delete("/:id", authorsOnly, deleteBulletinDraft);

export default router;
