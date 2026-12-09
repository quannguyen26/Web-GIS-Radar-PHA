import express from "express";
import {
  getBulletinStart,
  updateBulletinStart,
} from "../controllers/organizationController.js";
import { requireRole } from "../middleware/authMiddleware.js";

// Mounted at /api/organizations behind protectedRoute (see server.js)
const router = express.Router();

// Organization settings: ADMIN (own organization) and SYSTEM_ADMIN (any)
const settingsRoles = requireRole("SYSTEM_ADMIN", "ADMIN");

router.get("/:id/bulletin-start", settingsRoles, getBulletinStart);
router.put("/:id/bulletin-start", settingsRoles, updateBulletinStart);

export default router;
