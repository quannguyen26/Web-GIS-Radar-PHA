import path from "node:path";
import { randomUUID } from "node:crypto";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import multer from "multer";

const MB = 1024 * 1024;

// Read lazily: dotenv.config() runs in server.js after this module is imported
export const getUploadDir = () =>
  path.resolve(
    process.env.UPLOAD_DIR?.trim() ||
      path.join(import.meta.dirname, "../../uploads"),
  );

// Magic bytes at the start of each accepted image format
const IMAGE_SIGNATURES = [
  { type: "png", bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { type: "jpg", bytes: [0xff, 0xd8, 0xff] },
];

// Returns "png", "jpg" or null, judged by the file content (not its name)
export const detectImageType = (buffer) =>
  IMAGE_SIGNATURES.find(({ bytes }) =>
    bytes.every((byte, i) => buffer[i] === byte),
  )?.type ?? null;

const TYPE_LABELS = { png: "PNG", jpg: "JPG" };

// Receives one image in the "image" field; answers 400/413 in Vietnamese,
// otherwise sets req.file.imageType ("png" | "jpg") and continues
const createImageUpload = ({ maxMb, types }) => {
  const upload = multer({
    storage: multer.memoryStorage(), // keep in memory: check before saving
    limits: { fileSize: maxMb * MB, files: 1, fields: 0 },
  }).single("image");

  return (req, res, next) =>
    upload(req, res, (err) => {
      if (err?.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({ message: `Ảnh không được lớn hơn ${maxMb} MB` });
      }
      if (err instanceof multer.MulterError) {
        return res.status(400).json({ message: "Dữ liệu tải lên không hợp lệ" });
      }
      if (err) return next(err);
      if (!req.file) return res.status(400).json({ message: "Chưa chọn ảnh" });

      const type = detectImageType(req.file.buffer);
      if (!types.includes(type)) {
        const allowed = types.map((t) => TYPE_LABELS[t]).join(" hoặc ");
        return res.status(400).json({ message: `Chỉ nhận ảnh ${allowed}` });
      }
      req.file.imageType = type;
      next();
    });
};

export const radarImageUpload = createImageUpload({ maxMb: 5, types: ["png", "jpg"] });
export const signatureUpload = createImageUpload({ maxMb: 1, types: ["png"] });

// Sub-folders allowed under the upload dir
const IMAGE_KINDS = ["radar-images", "signatures"];

// Saves to <uploadDir>/<kind>/<userId>/<random>.<type>;
// returns { fileName, relativePath } (relativePath uses "/" on every OS)
export const saveImage = async ({ kind, userId, buffer, type }) => {
  if (!IMAGE_KINDS.includes(kind)) throw new Error(`Unknown image kind: ${kind}`);
  const fileName = `${randomUUID()}.${type}`;
  const dir = path.join(getUploadDir(), kind, String(userId));
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, fileName), buffer, { flag: "wx" });
  return { fileName, relativePath: path.posix.join(kind, String(userId), fileName) };
};

// Full path of a file saved by saveImage. Refuses any path that would leave
// the upload dir (e.g. "../../.env")
export const resolveUploadPath = (relativePath) => {
  const root = getUploadDir();
  const fullPath = path.resolve(root, relativePath);
  if (!fullPath.startsWith(root + path.sep)) {
    throw new Error(`Path outside upload dir: ${relativePath}`);
  }
  return fullPath;
};

// Deletes a file saved by saveImage; a file that is already gone is fine
export const deleteImage = async (relativePath) => {
  const fullPath = resolveUploadPath(relativePath);
  try {
    await unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

// Name of a saved image: the random UUID saveImage gives, plus its type
const SAVED_IMAGE_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg)$/;
export const isSavedImageName = (fileName) =>
  typeof fileName === "string" && SAVED_IMAGE_NAME.test(fileName);

// Relative path of a user's saved image (fileName must pass isSavedImageName)
export const imagePath = (kind, userId, fileName) =>
  path.posix.join(kind, String(userId), fileName);

/** True when the file of a user's saved image is on disk. */
export const imageExists = async (kind, userId, fileName) => {
  try {
    await access(resolveUploadPath(imagePath(kind, userId, fileName)));
    return true;
  } catch {
    return false;
  }
};
