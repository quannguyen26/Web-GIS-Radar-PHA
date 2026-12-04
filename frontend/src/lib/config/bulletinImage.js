// Height of the radar image in the bulletin, in mm (spec "Ngắt trang"):
// default 9.9 cm, at least 6 cm, at most what keeps the 11.5 x 9.9 ratio
// inside the 165 mm text width. The backend (bulletinService) uses the same
// min and max.
export const IMAGE_HEIGHT_MM = { default: 99, min: 60, max: 142 };

// Radar image upload limits (backend uploadMiddleware radarImageUpload)
export const RADAR_IMAGE_TYPES = ["image/png", "image/jpeg"];
export const RADAR_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
