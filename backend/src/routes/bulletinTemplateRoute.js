import express from "express";
import {
  getCurrentTemplate,
  getTemplateById,
} from "../controllers/bulletinTemplateController.js";
import { requireRole } from "../middleware/authMiddleware.js";

// Mounted at /api/bulletin-templates behind protectedRoute (see server.js)
const router = express.Router();

// Templates for composing bulletins: ADMIN and USER (they have an organization)
const authorsOnly = requireRole("ADMIN", "USER");

// "/current" must stay before "/:id", or Express would read it as an id
router.get("/current", authorsOnly, getCurrentTemplate);
router.get("/:id", authorsOnly, getTemplateById);

export default router;
