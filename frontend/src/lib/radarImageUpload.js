import api from "./api";
import {
  RADAR_IMAGE_MAX_BYTES,
  RADAR_IMAGE_TYPES,
} from "./config/bulletinImage";

// Quick checks before uploading a radar image, for a clear message (the
// backend checks the real content). Returns a message, or null when OK.
export const checkRadarImageFile = (file) => {
  if (!RADAR_IMAGE_TYPES.includes(file.type)) {
    return "Chỉ nhận ảnh PNG hoặc JPG";
  }
  if (file.size > RADAR_IMAGE_MAX_BYTES) {
    return "Ảnh không được lớn hơn 5 MB";
  }
  return null;
};

/**
 * Upload a radar image (POST /api/uploads/radar-images) and return the
 * saved file name. Throws the axios error on failure.
 */
export const uploadRadarImage = async (file) => {
  const form = new FormData();
  form.append("image", file);
  const res = await api.post("/uploads/radar-images", form, {
    // Not JSON: the browser sets multipart/form-data with its boundary
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data.fileName;
};
