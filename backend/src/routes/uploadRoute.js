import express from "express";
import {
  getRadarImage,
  uploadRadarImage,
} from "../controllers/uploadController.js";
import { requireRole } from "../middleware/authMiddleware.js";
import { radarImageUpload } from "../middleware/uploadMiddleware.js";

// Mounted at /api/uploads behind protectedRoute (see server.js)
const router = express.Router();

// Radar images belong to bulletins: ADMIN and USER only
const authorsOnly = requireRole("ADMIN", "USER");

router.post("/radar-images", authorsOnly, radarImageUpload, uploadRadarImage);
router.get("/radar-images/:fileName", authorsOnly, getRadarImage);

export default router;
