import {
  imagePath,
  isSavedImageName,
  resolveUploadPath,
  saveImage,
} from "../middleware/uploadMiddleware.js";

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

// GET /api/uploads/radar-images/:fileName  One of the caller's own radar
// images (only their own folder is read, so nobody sees another's images)
export const getRadarImage = (req, res) => {
  const { fileName } = req.params;
  if (!isSavedImageName(fileName)) {
    return res.status(400).json({ message: "Tên ảnh không hợp lệ" });
  }

  // A saved file never changes (new image = new name): cache it privately
  res.set("Cache-Control", "private, max-age=31536000, immutable");
  const fullPath = resolveUploadPath(
    imagePath("radar-images", req.user.id, fileName),
  );
  return res.sendFile(fullPath, (error) => {
    if (!error) return;
    if (!res.headersSent) {
      res.set("Cache-Control", "no-store");
      res.status(404).json({ message: "Không tìm thấy ảnh ra đa" });
    } else {
      console.error("Lỗi khi gửi ảnh ra đa", error);
    }
  });
};
