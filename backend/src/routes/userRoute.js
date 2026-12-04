import express from "express";
import {
  authMe,
  getSignature,
  getUser,
  listUsers,
  loadSignatureTarget,
  resetUserPassword,
  setUserActive,
  updateUser,
  uploadSignature,
} from "../controllers/userController.js";
import { requireRole } from "../middleware/authMiddleware.js";
import { signatureUpload } from "../middleware/uploadMiddleware.js";

// Mounted at /api/users behind protectedRoute (see server.js)
const router = express.Router();

// Any logged-in user: own profile. Must stay before "/:id".
router.get("/me", authMe);

// Signature: the user themself or whoever may manage them (checked in
// loadSignatureTarget, before the file is read)
router.get("/:id/signature", loadSignatureTarget, getSignature);
router.put("/:id/signature", loadSignatureTarget, signatureUpload, uploadSignature);

// User management: SYSTEM_ADMIN and ADMIN only (organization scope is
// checked inside the controllers)
const adminOnly = requireRole("SYSTEM_ADMIN", "ADMIN");

router.get("/", adminOnly, listUsers);
router.get("/:id", adminOnly, getUser);
router.patch("/:id", adminOnly, updateUser);
router.patch("/:id/active", adminOnly, setUserActive);
router.put("/:id/password", adminOnly, resetUserPassword);

export default router;
