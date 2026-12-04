import { useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ImageUp,
  Loader2,
  PenLine,
  Upload,
} from "lucide-react";
import api from "../../lib/api";
import { notify } from "../../lib/notify";
import useSignatureImage from "../../lib/useSignatureImage";

// Same limit as signatureUpload in the backend uploadMiddleware
const MAX_BYTES = 1024 * 1024;

// Shows a user's signature and lets them upload / replace it
// (GET and PUT /api/users/:id/signature). Used on the account page and in the
// user management dialog. The backend checks who may see or change it.
const SignatureCard = ({ userId, hasSignature, onUploaded }) => {
  // hasSignature comes from the profile; it turns true after an upload here
  const [exists, setExists] = useState(Boolean(hasSignature));
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  // Bumped after an upload so the image is fetched again
  const [version, setVersion] = useState(0);
  const inputRef = useRef(null);
  const { url: imageUrl, error: loadError } = useSignatureImage(
    userId,
    exists,
    version,
  );

  const uploadFile = async (file) => {
    if (!file) return;
    // Quick checks for a clear message; the backend checks the real content
    if (file.type !== "image/png") {
      notify.error("Chỉ nhận ảnh PNG");
      return;
    }
    if (file.size > MAX_BYTES) {
      notify.error("Ảnh không được lớn hơn 1 MB");
      return;
    }

    const form = new FormData();
    form.append("image", file);
    setIsUploading(true);
    try {
      const res = await api.put(`/users/${userId}/signature`, form, {
        // Not JSON: the browser sets multipart/form-data with its boundary
        headers: { "Content-Type": "multipart/form-data" },
      });
      notify.success(res.data?.message || "Đã lưu chữ ký");
      setExists(true);
      setVersion((v) => v + 1);
      onUploaded?.();
    } catch (error) {
      notify.error(error.response?.data?.message || "Không lưu được chữ ký.");
    } finally {
      setIsUploading(false);
      // Allow choosing the same file again
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const openPicker = () => {
    if (!isUploading) inputRef.current?.click();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    uploadFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#1e293b]">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <PenLine size={18} className="text-indigo-600 dark:text-indigo-400" />
        <span>Chữ ký</span>
      </h2>

      <input
        ref={inputRef}
        type="file"
        accept="image/png"
        className="hidden"
        onChange={(e) => uploadFile(e.target.files?.[0])}
      />

      {exists ? (
        <>
          <div className="mt-4 flex h-36 items-center justify-center rounded-xl border border-gray-200 bg-white p-3 dark:border-slate-700">
            {loadError ? (
              <span className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle size={16} />
                {loadError}
              </span>
            ) : imageUrl ? (
              // White box in dark mode too: signatures are dark ink
              <img
                src={imageUrl}
                alt="Ảnh chữ ký"
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <Loader2 size={20} className="animate-spin text-slate-400" />
            )}
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={openPicker}
              disabled={isUploading}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isUploading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Upload size={16} />
              )}
              <span>Thay chữ ký</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={openPicker}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            disabled={isUploading}
            className={`mt-4 flex h-36 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm transition-colors disabled:cursor-wait ${
              isDragOver
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                : "border-gray-300 text-slate-500 hover:border-indigo-400 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-400 dark:hover:bg-slate-800/50"
            }`}
          >
            {isUploading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <ImageUp size={24} />
            )}
            <span>Kéo thả hoặc bấm để chọn ảnh PNG</span>
          </button>
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>Chưa có chữ ký thì không ban hành được bản tin.</span>
          </p>
        </>
      )}

      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        PNG, tối đa 1 MB. Nên dùng nền trong suốt, nét đậm.
      </p>
    </div>
  );
};

export default SignatureCard;
