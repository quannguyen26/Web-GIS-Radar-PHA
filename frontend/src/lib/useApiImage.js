import { useEffect, useState } from "react";
import api from "./api";

const NOTHING = { url: null, error: null };

// Loads a picture from the API (path under /api, e.g. "/users/4/signature")
// and gives a local blob URL for <img src>. The access token lives in memory,
// so an <img src="/api/..."> could not send it. `path` null = nothing to
// load. `version`: change it to load the same path again. `errorText`: shown
// when loading fails. Returns { url, error }; both null while loading.
const useApiImage = (path, errorText, version = 0) => {
  // Result tagged with what it was loaded for, so an old picture is never
  // shown for another path or version
  const [result, setResult] = useState({ key: null, ...NOTHING });
  const key = `${path}:${version}`;

  useEffect(() => {
    if (!path) return undefined;
    let isCancelled = false;
    let url = null;

    api
      .get(path, { responseType: "blob" })
      .then((res) => {
        if (isCancelled) return;
        url = URL.createObjectURL(res.data);
        setResult({ key, url, error: null });
      })
      .catch(() => {
        if (!isCancelled) setResult({ key, url: null, error: errorText });
      });

    return () => {
      isCancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path, errorText, key]);

  return path && result.key === key
    ? { url: result.url, error: result.error }
    : NOTHING;
};

export default useApiImage;
