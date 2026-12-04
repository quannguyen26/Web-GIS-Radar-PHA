import { useEffect, useState } from "react";
import api from "./api";

const NOTHING = { url: null, error: null };

// Loads a user's signature picture (GET /api/users/:id/signature) and gives a
// local blob URL for <img src>. The access token lives in memory, so an
// <img src="/api/..."> could not send it. `version`: change it to load again
// (after an upload). Returns { url, error }; both null while loading or when
// `enabled` is false.
const useSignatureImage = (userId, enabled, version = 0) => {
  // Result tagged with what it was loaded for, so an old picture is never
  // shown for another user or version
  const [result, setResult] = useState({ key: null, ...NOTHING });
  const key = `${userId}:${version}`;

  useEffect(() => {
    if (!enabled || userId == null) return undefined;
    let isCancelled = false;
    let url = null;

    api
      .get(`/users/${userId}/signature`, { responseType: "blob" })
      .then((res) => {
        if (isCancelled) return;
        url = URL.createObjectURL(res.data);
        setResult({ key, url, error: null });
      })
      .catch(() => {
        if (!isCancelled) {
          setResult({ key, url: null, error: "Không tải được ảnh chữ ký." });
        }
      });

    return () => {
      isCancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [userId, enabled, key]);

  return enabled && result.key === key
    ? { url: result.url, error: result.error }
    : NOTHING;
};

export default useSignatureImage;
