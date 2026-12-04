import express from "express";
import { uploadRadarImage } from "../controllers/uploadController.js";
import { requireRole } from "../middleware/authMiddleware.js";
import { radarImageUpload } from "../middleware/uploadMiddleware.js";

// Mounted at /api/uploads behind protectedRoute (see server.js)
const router = express.Router();

// Radar images belong to bulletins: ADMIN and USER only
router.post("/radar-images", requireRole("ADMIN", "USER"), radarImageUpload, uploadRadarImage);

export default router;
