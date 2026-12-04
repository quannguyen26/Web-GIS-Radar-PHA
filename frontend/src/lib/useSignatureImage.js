import useApiImage from "./useApiImage";

// A user's signature picture (GET /api/users/:id/signature) as a blob URL.
// `version`: change it to load again (after an upload). Returns
// { url, error }; both null while loading or when `enabled` is false.
const useSignatureImage = (userId, enabled, version = 0) =>
  useApiImage(
    enabled && userId != null ? `/users/${userId}/signature` : null,
    "Không tải được ảnh chữ ký.",
    version,
  );

export default useSignatureImage;
