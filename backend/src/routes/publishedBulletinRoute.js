import express from "express";
import {
  getPublishedDocx,
  getPublishedFilters,
  getPublishedPdf,
  listPublished,
} from "../controllers/publishedBulletinController.js";
import { protectedRoute } from "../middleware/authMiddleware.js";

// Mounted at /api/bulletins/published WITHOUT protectedRoute (see server.js):
// everyone may list published bulletins and open their PDF (step 5.4).
const router = express.Router();

router.get("/", listPublished);
// "/filters" must stay before "/:id/..."
router.get("/filters", getPublishedFilters);
router.get("/:id/pdf", getPublishedPdf);
// The Word file needs a login (any role), like the spec's permission table
router.get("/:id/docx", protectedRoute, getPublishedDocx);

export default router;
