// Helpers for files the API sends (docx, pdf), shared by the compose page
// and the bulletin list.

// Message of an API error whose body came as a Blob (responseType "blob")
export const blobErrorMessage = async (error, fallback) => {
  try {
    const data = error.response?.data;
    const json = data instanceof Blob ? JSON.parse(await data.text()) : data;
    return json?.message || fallback;
  } catch {
    return fallback;
  }
};

// File name the server gives in Content-Disposition
export const fileNameOf = (res, fallback) =>
  /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
  fallback;

// Save a file to the user's computer (a download)
export const downloadFile = ({ blob, fileName }) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};
