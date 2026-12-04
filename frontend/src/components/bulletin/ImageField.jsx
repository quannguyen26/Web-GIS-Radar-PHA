import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, ImageUp, Loader2, Map as MapIcon, X } from "lucide-react";
import { notify } from "../../lib/notify";
import useApiImage from "../../lib/useApiImage";
import { useConfirm } from "../../context/ConfirmContext";
import { RADAR_IMAGE_TYPES } from "../../lib/config/bulletinImage";
import {
  checkRadarImageFile,
  uploadRadarImage,
} from "../../lib/radarImageUpload";
import FieldShell from "./FieldShell";
import MapCaptureDialog from "./MapCaptureDialog";

const buttonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-slate-300 bg-white px-3.5 text-[13px] font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800";

// The element being typed in (input, textarea, contenteditable)
const isTextTarget = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    target.tagName === "TEXTAREA" ||
    (target.tagName === "INPUT" &&
      !["checkbox", "radio", "button", "file"].includes(target.type)));

// First image file in a clipboard / drop list, or null
const imageFileOf = (files) =>
  Array.from(files || []).find((file) => file.type.startsWith("image/")) ??
  null;

// Radar image box (step 3.4): paste with Ctrl+V anywhere on the page, click
// the box to choose a file, or drop one on it; × removes the picture. The
// picture is uploaded at once (POST /api/uploads/radar-images); the value is
// { fileName, heightMm }. "Chụp từ bản đồ" (step 3.7) opens the map capture
// dialog; onCapture(value, timestamp) then sets the image and its time.
// heightMm: the height the preview shows now, kept for a new picture.
const ImageField = ({ field, value, error, onChange, heightMm, onCapture }) => {
  const confirm = useConfirm();
  const [isUploading, setIsUploading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef(null);
  const fileName = value?.fileName ?? null;
  const { url, error: loadError } = useApiImage(
    fileName ? `/uploads/radar-images/${fileName}` : null,
    "Không tải được ảnh ra đa.",
  );

  // Latest props for the page-wide paste listener, which is added once
  const latest = useRef(null);
  useEffect(() => {
    latest.current = { value, onChange, heightMm, isUploading, isCapturing };
  });

  const uploadFile = async (file) => {
    const current = latest.current;
    if (!file || current.isUploading) return;
    const fileError = checkRadarImageFile(file);
    if (fileError) {
      notify.error(fileError);
      return;
    }

    setIsUploading(true);
    try {
      const newName = await uploadRadarImage(file);
      // The draft's next save deletes the old file on the server
      current.onChange({
        fileName: newName,
        heightMm: current.value?.heightMm ?? current.heightMm,
      });
      notify.success("Đã thêm ảnh ra đa");
    } catch (err) {
      notify.error(err.response?.data?.message || "Không tải được ảnh lên.");
    } finally {
      setIsUploading(false);
      // Allow choosing the same file again
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  // Ctrl+V anywhere on the page puts a copied picture here, except when
  // pasting text into a box being typed in
  useEffect(() => {
    const handlePaste = (e) => {
      const data = e.clipboardData;
      const file = imageFileOf(data?.files);
      if (!file || latest.current.isCapturing) return;
      if (isTextTarget(e.target) && data.types.includes("text/plain")) return;
      e.preventDefault();
      uploadFile(file);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
    // Added once: uploadFile reads the latest props through latest.current
  }, []);

  const handleRemove = async () => {
    const isConfirmed = await confirm({
      title: "Bỏ ảnh ra đa?",
      message: "Ảnh sẽ bị xóa khỏi bản nháp.",
      confirmText: "Bỏ ảnh",
      tone: "danger",
    });
    if (isConfirmed) onChange(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    uploadFile(imageFileOf(e.dataTransfer.files));
  };

  return (
    <FieldShell label={field.label} error={error}>
      <input
        ref={inputRef}
        type="file"
        accept={RADAR_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(e) => uploadFile(e.target.files?.[0])}
      />
      <div className="flex flex-wrap gap-4">
        {/* Picture, or a drop zone while there is none. Click: choose a
            file (replaces the picture); × in the corner removes it */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => !isUploading && inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={handleDrop}
            aria-label={fileName ? "Thay ảnh ra đa" : "Chọn ảnh ra đa"}
            className={`flex h-[130px] w-[180px] items-center justify-center overflow-hidden rounded-xl border text-center text-xs ${
              isDragOver
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15"
                : fileName
                  ? "border-slate-300 bg-white dark:border-slate-700"
                  : `border-dashed bg-slate-50 dark:bg-slate-900/60 ${
                      error
                        ? "border-rose-500 dark:border-rose-400"
                        : "border-slate-300 dark:border-slate-600"
                    }`
            }`}
          >
            {isUploading || (fileName && !url && !loadError) ? (
              <Loader2 size={20} className="animate-spin text-slate-400" />
            ) : loadError ? (
              <span className="flex items-center gap-1.5 px-2 text-rose-600 dark:text-rose-400">
                <AlertCircle size={16} className="shrink-0" />
                {loadError}
              </span>
            ) : url ? (
              <img
                src={url}
                alt="Ảnh ra đa đã chọn"
                className="h-full w-full object-contain"
              />
            ) : (
              <span className="flex flex-col items-center gap-1.5 px-3 text-slate-500 dark:text-slate-400">
                <ImageUp size={22} />
                Ctrl+V để dán, hoặc kéo thả / bấm để chọn ảnh
              </span>
            )}
          </button>
          {fileName && !isUploading && (
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Bỏ ảnh ra đa"
              title="Bỏ ảnh"
              className="absolute -top-2.5 -right-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 shadow-sm hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex min-w-[200px] flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsCapturing(true)}
              disabled={isUploading}
              className={buttonClass}
            >
              <MapIcon size={16} />
              Chụp từ bản đồ
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Chụp màn hình rồi bấm Ctrl+V ở bất kỳ đâu trên trang, hoặc bấm vào ô
            ảnh để chọn file (bấm lại để thay ảnh). PNG hoặc JPG, tối đa 5 MB.
            Chỉnh cao ảnh ở phần xem trước.
          </p>
        </div>
      </div>
      {isCapturing && (
        <MapCaptureDialog
          onClose={() => setIsCapturing(false)}
          onCaptured={({ fileName: newName, timestamp }) => {
            setIsCapturing(false);
            onCapture(
              { fileName: newName, heightMm: value?.heightMm ?? heightMm },
              timestamp,
            );
          }}
        />
      )}
    </FieldShell>
  );
};

export default ImageField;
