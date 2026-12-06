import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  CloudOff,
  FileText,
  Loader2,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { useConfirm } from "../context/ConfirmContext";
import BulletinField from "../components/bulletin/BulletinField";
import BulletinPreview from "../components/bulletin/preview/BulletinPreview";
import { buildPlaceholderTexts } from "../lib/bulletinPlaceholders";
import {
  groupFieldsIntoSections,
  isEmpty,
  issueDayOf,
  validateField,
} from "../lib/bulletinForm";
import { readLocalDraft, removeLocalDraft } from "../lib/draftStorage";
import { notify } from "../lib/notify";
import { useDraftAutosave } from "../lib/useDraftAutosave";
import useSignatureImage from "../lib/useSignatureImage";
import useApiImage from "../lib/useApiImage";
import { IMAGE_HEIGHT_MM } from "../lib/config/bulletinImage";
import { formatTimestamp, toLocalDatetime } from "../lib/mapCapture";

const pad = (n) => String(n).padStart(2, "0");

// A Date as "dd/mm/yyyy"
const formatDate = (d) =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

// A Date as "HH:mm"
const formatClock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// Next 5-minute mark after now as "HH:mm" (spec: issue time is auto-filled
// with the next 5-minute mark and the author may change it)
const next5Minutes = () => {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(Math.floor(d.getMinutes() / 5) * 5 + 5);
  return formatClock(d);
};

// Starting values: each field's default, plus auto-filled editable times
const initialValues = (fields) => {
  const values = {};
  for (const field of fields) {
    if (field.default !== undefined) values[field.key] = field.default;
    if (field.autoFill === "next5Minutes") values[field.key] = next5Minutes();
  }
  return values;
};

// True when some field holds more than its starting value (spec: defaults
// and auto-filled times do not count as typed in, so no draft is created)
const hasRealInput = (values, startValues) =>
  Object.entries(values).some(
    ([key, value]) =>
      !isEmpty(value) &&
      JSON.stringify(value) !== JSON.stringify(startValues[key]),
  );

// Keys that hold a value: their errors show at once on an opened draft
const filledKeys = (values) =>
  Object.fromEntries(
    Object.keys(values)
      .filter((key) => !isEmpty(values[key]))
      .map((key) => [key, true]),
  );

// Message of a failed file request: with responseType "blob" the server's
// JSON error ({ message }) also arrives as a Blob
const blobErrorMessage = async (error, fallback) => {
  try {
    const data = error.response?.data;
    const json = data instanceof Blob ? JSON.parse(await data.text()) : data;
    return json?.message || fallback;
  } catch {
    return fallback;
  }
};

// Short inputs and system-filled boxes take half a row (two per row)
const isHalfWidth = (field) =>
  field.type === "number" ||
  field.type === "time" ||
  (field.autoFill && !field.editable);

const headerButtonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800";

// Compose page: a new bulletin (/bulletins/new) or one of the author's
// drafts (/bulletins/:id/edit). The form comes from the template's field
// list (step 2.7); it is saved automatically (step 2.11).
const BulletinCompose = () => {
  const { id: routeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const confirm = useConfirm();
  // Signature {26}: drafts are the author's own, so it is the current user's
  const hasSignature = Boolean(user?.hasSignature);
  const { url: signatureUrl, error: signatureError } = useSignatureImage(
    user?.id,
    hasSignature,
  );
  const [template, setTemplate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [values, setValues] = useState({});
  // Values the form started with (defaults), to tell real input from them
  const [startValues, setStartValues] = useState({});
  // Keys the author has changed: only those show their error for now
  const [touched, setTouched] = useState({});
  const [draftId, setDraftId] = useState(null);
  // Unsaved content of a new bulletin left in the browser last time
  const [restoreOffer, setRestoreOffer] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  // Image height while there is no image yet (then it is kept in the image's
  // value, saved with the draft)
  const [looseImageHeight, setLooseImageHeight] = useState(
    IMAGE_HEIGHT_MM.default,
  );

  // The first save created the draft: move to its address (no reload)
  const handleCreated = useCallback(
    (id) => {
      setDraftId(id);
      navigate(`/bulletins/${id}/edit`, { replace: true });
    },
    [navigate],
  );

  const autosave = useDraftAutosave({
    userId: user?.id,
    draftId,
    templateId: template?.id,
    onCreated: handleCreated,
  });
  const { attach, schedule } = autosave;

  // Load the draft and the template version it was made with, or the
  // current template for a new bulletin
  useEffect(() => {
    // The draft on screen is already loaded (opened, or just created by
    // the first save, even if the address has not changed yet)
    if (draftId && (!routeId || Number(routeId) === draftId)) {
      return undefined;
    }
    let isCancelled = false;

    const loadDraft = async () => {
      const draftRes = await api.get(`/bulletins/${routeId}`);
      const draft = draftRes.data;
      const templateRes = await api.get(
        `/bulletin-templates/${draft.templateId}`,
      );
      if (isCancelled) return;
      // A copy the server did not get yet is newer: use it and send it
      const local = readLocalDraft(user.id, draft.id);
      const loaded = local?.values ?? draft.fieldValues ?? {};
      setTemplate(templateRes.data);
      setStartValues(initialValues(templateRes.data.fields));
      setDraftId(draft.id);
      attach(draft.id);
      setValues(loaded);
      setTouched(filledKeys(loaded));
      if (local) schedule(loaded, true);
    };

    const loadNew = async () => {
      const res = await api.get("/bulletin-templates/current");
      if (isCancelled) return;
      const start = initialValues(res.data.fields);
      setTemplate(res.data);
      setStartValues(start);
      setValues(start);
      // Content of a new bulletin that never reached the server
      const local = readLocalDraft(user.id, "new");
      if (local?.templateId === res.data.id) setRestoreOffer(local);
      else if (local) removeLocalDraft(user.id, "new"); // older template
    };

    (routeId ? loadDraft() : loadNew())
      .catch((error) => {
        if (!isCancelled) {
          setLoadError(
            error.response?.data?.message || "Không tải được bản tin.",
          );
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });
    return () => {
      isCancelled = true;
    };
  }, [routeId, draftId, user.id, attach, schedule]);

  // Change several fields at once: changes = { key: newValue, ... }
  const handleChanges = (changes) => {
    const next = { ...values, ...changes };
    const changedKeys = Object.keys(changes);
    // A field whose options come from a changed one (Tỉnh có Zmax from Tỉnh
    // có mưa dông) drops the items that are no longer offered
    for (const field of template.fields) {
      if (
        changedKeys.includes(field.optionsFrom) &&
        Array.isArray(next[field.key])
      ) {
        const source = next[field.optionsFrom];
        const offered = Array.isArray(source) ? source : [];
        next[field.key] = next[field.key].filter((item) =>
          offered.includes(item),
        );
      }
    }
    setValues(next);
    setRestoreOffer(null); // typing means starting over
    schedule(next, hasRealInput(next, startValues));
    setTouched((prev) => {
      const nextTouched = { ...prev };
      for (const key of changedKeys) nextTouched[key] = true;
      // Fields with a rule against a changed one are checked again too, so
      // an auto-filled issue time shows its error when the image time moves
      for (const field of template.fields) {
        const dependsOnChange = (field.rules || []).some((r) =>
          changedKeys.includes(r.field),
        );
        if (dependsOnChange && !isEmpty(values[field.key])) {
          nextTouched[field.key] = true;
        }
      }
      return nextTouched;
    });
  };

  const handleChange = (key, newValue) => handleChanges({ [key]: newValue });

  // Radar image {28}: the template's image field and its value
  // ({ fileName, heightMm } or empty)
  const imageField = template?.fields.find((f) => f.type === "image");
  const imageValue = imageField ? values[imageField.key] : null;
  const imageHeightMm = imageValue?.heightMm ?? looseImageHeight;
  const { url: imageUrl, error: imageError } = useApiImage(
    imageValue?.fileName
      ? `/uploads/radar-images/${imageValue.fileName}`
      : null,
    "Không tải được ảnh ra đa.",
  );

  // Picture captured from the map (step 3.7): the image, and the fields
  // filled from its time ("image.capturedTime": Giờ ảnh), always replaced
  // so they match the picture (chosen 04/12/2026)
  const handleImageCapture = (imageValue, timestamp) => {
    const changes = { [imageField.key]: imageValue };
    const timeFields = template.fields.filter(
      (f) => f.autoFill === "image.capturedTime",
    );
    for (const field of timeFields) {
      changes[field.key] = toLocalDatetime(timestamp);
    }
    handleChanges(changes);
    const { clock, date } = formatTimestamp(timestamp);
    notify.success(
      timeFields.length > 0
        ? `Đã thêm ảnh ra đa và điền giờ ảnh ${clock} ngày ${date}`
        : "Đã thêm ảnh ra đa",
    );
  };

  // "Cao ảnh" in the preview: saved with the image, if there is one
  const handleImageHeightChange = (heightMm) => {
    if (imageValue) handleChange(imageField.key, { ...imageValue, heightMm });
    else setLooseImageHeight(heightMm);
  };

  // Put back the unsaved content of last time, and save it
  const handleRestore = () => {
    const restored = restoreOffer.values;
    setValues(restored);
    setTouched(filledKeys(restored));
    setRestoreOffer(null);
    schedule(restored, hasRealInput(restored, startValues));
  };

  const handleDiscard = () => {
    removeLocalDraft(user.id, "new");
    setRestoreOffer(null);
  };

  // "Xóa nháp": delete the draft (or drop a bulletin not saved yet) and go
  // back to the list
  const handleDelete = async () => {
    const isConfirmed = await confirm(
      draftId
        ? {
            title: "Xóa bản nháp?",
            message: "Bản nháp này sẽ bị xóa và không khôi phục lại được.",
            confirmText: "Xóa",
            tone: "danger",
          }
        : {
            title: "Bỏ nội dung đang soạn?",
            message: "Nội dung chưa được lưu sẽ mất.",
            confirmText: "Bỏ",
            tone: "danger",
          },
    );
    if (!isConfirmed) return;
    setIsDeleting(true);
    autosave.cancel();
    try {
      if (draftId) await api.delete(`/bulletins/${draftId}`);
      removeLocalDraft(user.id, draftId ?? "new");
      // The toast stays visible on the list page
      notify.success(draftId ? "Đã xóa bản nháp" : "Đã bỏ nội dung đang soạn");
      navigate("/bulletins");
    } catch (error) {
      notify.error(error.response?.data?.message || "Không xóa được bản nháp.");
      setIsDeleting(false);
    }
  };

  // "Lưu nháp": save at once and say how it went
  const handleSaveNow = async () => {
    const isSaved = await autosave.saveNow();
    if (isSaved) {
      notify.success("Đã lưu nháp");
    } else {
      notify.error(
        "Chưa lưu được lên máy chủ. Nội dung vẫn được giữ trên trình duyệt và sẽ tự lưu lại.",
      );
    }
  };

  // "Tải file Word": the saved draft as a .docx download (offered when the
  // PDF cannot be made, spec "Khi server lỗi")
  const downloadDocx = async (id) => {
    try {
      const res = await api.get(`/bulletins/${id}/docx`, {
        responseType: "blob",
      });
      const fileName =
        /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
        "ban-tin.docx";
      const url = URL.createObjectURL(res.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      notify.error(await blobErrorMessage(error, "Không tải được file Word."));
    }
  };

  // "Xem thử PDF": save first (the PDF is made from the saved draft), then
  // show it in a new tab. The tab is opened at the click, before any wait,
  // or the browser would block it as a pop-up.
  const handlePreviewPdf = async () => {
    const tab = window.open("", "_blank");
    if (tab) {
      tab.document.title = "Đang tạo PDF…";
      tab.document.body.textContent = "Đang tạo PDF, vui lòng chờ…";
    }
    setIsPreviewing(true);
    try {
      const isSaved = await autosave.saveNow();
      if (!isSaved) {
        tab?.close();
        notify.error(
          "Chưa lưu được nháp lên máy chủ nên chưa xem thử được PDF. Hãy thử lại sau.",
        );
        return;
      }
      const res = await api.get(`/bulletins/${draftId}/pdf`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      if (tab) {
        tab.location.href = url;
      } else {
        // The browser blocked the new tab: download the PDF instead (a tab
        // opened after the wait would be blocked too)
        const link = document.createElement("a");
        link.href = url;
        link.download =
          /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
          "ban-tin.pdf";
        link.click();
      }
      // Long enough for the tab to load it
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
    } catch (error) {
      tab?.close();
      const message = await blobErrorMessage(error, "Không xem thử được PDF.");
      // The PDF step failed (502/503/504): the Word file can still be had
      const canGetWord = [502, 503, 504].includes(error.response?.status);
      notify.error(
        message,
        canGetWord
          ? {
              action: {
                label: "Tải file Word",
                onClick: () => downloadDocx(draftId),
              },
            }
          : undefined,
      );
    } finally {
      setIsPreviewing(false);
    }
  };

  // Issue date: the day of the issue time, placed after the image time
  // (the field with an "after" rule, e.g. Giờ phát tin after Giờ ảnh)
  const issueField = template?.fields.find((f) =>
    (f.rules || []).some((r) => r.check === "after"),
  );
  const afterRule = issueField?.rules.find((r) => r.check === "after");
  // Only while the issue time is valid (09:50 after 10:00 is an error, not
  // the next day)
  const issueDay =
    issueField &&
    !validateField(issueField, values) &&
    issueDayOf(values[issueField.key], values[afterRule.field]);

  // What each system-filled field shows, by its "autoFill" source
  const autoTexts = {
    "issue.number": "Cấp khi ban hành",
    "issue.date": issueDay
      ? `Tự điền: ${formatDate(issueDay)}`
      : "Theo giờ ảnh",
    "field.imageTime": "Tự lấy theo giờ ảnh",
    "user.fullName": user?.fullName || "—",
  };

  // Options of a field taken from another field's chosen items
  const resolveField = (field) => {
    // Province list borrowed from another field's options (all of them, not
    // only the chosen ones: the two fields stay independent)
    if (field.provincesFrom) {
      const source = template.fields.find((f) => f.key === field.provincesFrom);
      const provinces = (source?.options || []).map((o) => o.value);
      return { field: { ...field, provinces } };
    }
    if (!field.optionsFrom) return { field };
    const source = template.fields.find((f) => f.key === field.optionsFrom);
    const chosen = values[field.optionsFrom];
    const options = (source?.options || []).filter(
      (o) => Array.isArray(chosen) && chosen.includes(o.value),
    );
    return {
      field: { ...field, options },
      emptyHint: `Chọn "${source?.label}" trước`,
    };
  };

  const renderField = (rawField) => {
    const { field, emptyHint } = resolveField(rawField);
    const error = touched[field.key] ? validateField(field, values) : null;
    return (
      <div
        key={field.key}
        className={isHalfWidth(field) ? "col-span-1" : "col-span-2"}
      >
        <BulletinField
          field={field}
          value={values[field.key]}
          error={error}
          onChange={(newValue) => handleChange(field.key, newValue)}
          autoText={autoTexts[field.autoFill]}
          emptyHint={emptyHint}
          imageHeightMm={imageHeightMm}
          onImageCapture={handleImageCapture}
        />
      </div>
    );
  };

  const canSave = Boolean(draftId) || hasRealInput(values, startValues);

  // Save state shown under the title
  const saveState = {
    idle: draftId
      ? { text: "Đã lưu" }
      : { text: "Bản nháp được tạo khi bạn nhập trường đầu tiên" },
    pending: { text: "Có thay đổi chưa lưu…" },
    saving: { text: "Đang lưu…", icon: "spin" },
    saved: {
      text: `Đã lưu lúc ${autosave.savedAt ? formatClock(autosave.savedAt) : ""}`,
      icon: "ok",
    },
    error: {
      text: "Chưa lưu được lên máy chủ: đã giữ tạm trên trình duyệt, sẽ tự thử lại",
      icon: "offline",
    },
  }[autosave.status];

  return (
    <div className="w-full px-4 pt-7 pb-10 text-slate-800 md:px-8 dark:text-slate-200">
      {/* Composing is desktop only (1024px and up) */}
      <p className="text-sm text-slate-600 lg:hidden dark:text-slate-400">
        Soạn bản tin trên máy tính.
      </p>

      <div className="hidden lg:block">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[26px] font-extrabold tracking-[-0.01em]">
              Soạn bản tin
            </h1>
            {template && (
              <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600 dark:text-slate-400">
                <span>{template.name}</span>
                <span aria-hidden="true">·</span>
                <span
                  role="status"
                  className={`inline-flex items-center gap-1.5 ${
                    autosave.status === "error"
                      ? "text-amber-700 dark:text-amber-400"
                      : ""
                  }`}
                >
                  {saveState.icon === "spin" && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  {saveState.icon === "ok" && (
                    <CheckCircle2
                      size={14}
                      className="text-green-600 dark:text-green-400"
                    />
                  )}
                  {saveState.icon === "offline" && <CloudOff size={14} />}
                  {saveState.text}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDelete}
              disabled={!template || isDeleting}
              className={`${headerButtonClass} text-rose-600 dark:text-rose-400`}
            >
              {isDeleting ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
              Xóa nháp
            </button>
            <button
              type="button"
              onClick={handleSaveNow}
              disabled={!template || !canSave || autosave.status === "saving"}
              title={canSave ? undefined : "Nhập ít nhất một trường trước"}
              className={headerButtonClass}
            >
              <Save size={16} />
              Lưu nháp
            </button>
            <button
              type="button"
              onClick={handlePreviewPdf}
              disabled={!template || !draftId || isPreviewing}
              title={draftId ? undefined : "Nhập ít nhất một trường trước"}
              className={headerButtonClass}
            >
              {isPreviewing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <FileText size={16} />
              )}
              Xem thử PDF
            </button>
            {/* Button of the design that works from a later phase */}
            <button
              type="button"
              disabled
              title="Làm ở giai đoạn 5"
              className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-xl bg-indigo-600 px-5 text-[13px] font-bold text-white opacity-50"
            >
              <Send size={16} />
              Ban hành và gửi mail
            </button>
          </div>
        </div>

        {restoreOffer && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span className="flex-1">
              Có nội dung soạn dở chưa lưu lên máy chủ (lúc{" "}
              {formatClock(new Date(restoreOffer.savedAt))}{" "}
              {formatDate(new Date(restoreOffer.savedAt))}).
            </span>
            <button
              type="button"
              onClick={handleRestore}
              className="min-h-9 rounded-lg bg-amber-600 px-3 font-semibold text-white hover:bg-amber-700"
            >
              Khôi phục
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              className="min-h-9 rounded-lg border border-amber-300 px-3 font-semibold hover:bg-amber-100 dark:border-amber-800 dark:hover:bg-amber-900/40"
            >
              Bỏ
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="mt-5 flex items-center justify-center gap-2 p-10 text-[13px] text-slate-500 dark:text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            <span>Đang tải bản tin...</span>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        ) : (
          // Two columns: form on the left, preview on the right
          <div className="mt-5 grid grid-cols-2 items-start gap-6">
            <form
              noValidate
              onSubmit={(e) => e.preventDefault()}
              className="flex flex-col gap-4"
            >
              {groupFieldsIntoSections(template).map((section) => (
                <section
                  key={section.title}
                  className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#1e293b]"
                >
                  <h2 className="text-[15px] font-extrabold">
                    {section.title}
                  </h2>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                    {section.fields.map(renderField)}
                  </div>
                </section>
              ))}
            </form>

            {/* Stays in view while the form scrolls; scrolls on its own so
                every page of the preview can be reached */}
            <aside
              aria-label="Xem trước bản tin"
              className="scrollbar-soft sticky top-4 max-h-[calc(100dvh-6rem)] overflow-y-auto pr-2 pb-4"
            >
              <BulletinPreview
                templateCode={template.code}
                texts={buildPlaceholderTexts(template, values, {
                  issueDay: issueDay || null,
                  userFullName: user?.fullName,
                  bulletinNumber: null, // given when issued (steps 5.1, 5.2)
                })}
                signatureUrl={signatureUrl}
                signatureText={
                  !hasSignature
                    ? "Chưa có chữ ký"
                    : signatureError || "Đang tải chữ ký…"
                }
                imageUrl={imageUrl}
                imageText={
                  !imageValue
                    ? "Ảnh ra đa: dán (Ctrl+V) hoặc tải lên ở mục 2"
                    : imageError || "Đang tải ảnh ra đa…"
                }
                imageHeightMm={imageHeightMm}
                onImageHeightChange={handleImageHeightChange}
              />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulletinCompose;
