import { saveImage } from "../middleware/uploadMiddleware.js";

// POST /api/uploads/radar-images  multipart field "image" (PNG/JPG, ≤ 5 MB)
// Saves into the caller's own folder; the draft stores the returned fileName
export const uploadRadarImage = async (req, res) => {
  try {
    const { fileName } = await saveImage({
      kind: "radar-images",
      userId: req.user.id,
      buffer: req.file.buffer,
      type: req.file.imageType,
    });
    return res.status(201).json({ fileName });
  } catch (error) {
    console.error("Lỗi khi lưu ảnh ra đa", error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};
