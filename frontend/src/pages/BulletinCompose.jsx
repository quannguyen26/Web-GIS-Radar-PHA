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
  MAX_ISSUE_GAP_MINUTES,
  minutesToIssue,
  timeAfterImage,
  validateField,
} from "../lib/bulletinForm";
import { fetchProductTimes } from "../lib/radarTimes";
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

// Provisional image time of a new bulletin: the newest time of this
// product, waited for at most this long
const LATEST_TIME_PRODUCT = "MAX";
const LATEST_TIME_WAIT_MS = 5000;

// The field an issue time must come after (its "after" rule), if any
const afterFieldOf = (field) =>
  field.rules?.find((r) => r.check === "after")?.field;

// Starting values: each field's default, plus auto-filled editable times.
// latestTime (optional): newest radar timestamp, used as a provisional image
// time; the issue time is then 15 minutes after it, else the next 5-minute
// mark (chosen 07/12/2026)
const initialValues = (fields, latestTime) => {
  const values = {};
  for (const field of fields) {
    if (field.default !== undefined) values[field.key] = field.default;
    if (field.autoFill === "image.capturedTime" && latestTime) {
      values[field.key] = toLocalDatetime(latestTime);
    }
  }
  for (const field of fields) {
    if (field.autoFill === "next5Minutes") {
      values[field.key] =
        timeAfterImage(values[afterFieldOf(field)]) ?? next5Minutes();
    }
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

// File name the server gives in Content-Disposition
const fileNameOf = (res, fallback) =>
  /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
  fallback;

// Fill the "Xem thử PDF" tab: a bar with the file name and a "Tải PDF" link
// that saves under that name (the PDF viewer's own button would name the
// file after the random blob id), and the PDF below it. The tab has no
// Tailwind, hence inline styles.
const WAIT_PAGE_CSS = `
  .wait { min-height: 100vh; display: flex; align-items: center;
    justify-content: center; box-sizing: border-box; padding: 24px;
    font-family: system-ui, "Segoe UI", sans-serif;
    background: #f1f5f9; color: #0f172a; }
  .wait-card { width: 100%; max-width: 380px; padding: 36px 32px;
    border-radius: 20px; background: #fff; text-align: center;
    box-shadow: 0 10px 30px rgba(15, 23, 42, 0.12); }
  .wait-spinner { width: 48px; height: 48px; margin: 0 auto 20px;
    border: 4px solid #e0e7ff; border-top-color: #4f46e5;
    border-radius: 50%; animation: wait-spin 0.9s linear infinite; }
  .wait h1 { margin: 0 0 8px; font-size: 18px; font-weight: 800; }
  .wait p { margin: 0; font-size: 14px; line-height: 1.5; color: #475569; }
  .wait .wait-time { margin-top: 16px; font-size: 13px; color: #64748b;
    font-variant-numeric: tabular-nums; }
  @keyframes wait-spin { to { transform: rotate(360deg); } }
  @media (prefers-color-scheme: dark) {
    .wait { background: #020617; color: #f1f5f9; }
    .wait-card { background: #0f172a; box-shadow: none;
      border: 1px solid #1e293b; }
    .wait-spinner { border-color: #312e81; border-top-color: #818cf8; }
    .wait p, .wait .wait-time { color: #94a3b8; }
  }
`;

// Waiting page of the "Xem thử PDF" tab: a spinner, what is happening and
// the seconds waited so far. Returns a function that stops the counter.
const showWaitInTab = (tab) => {
  const doc = tab.document;
  doc.title = "Đang tạo PDF…";
  const style = doc.createElement("style");
  style.textContent = WAIT_PAGE_CSS;
  doc.head.append(style);

  const card = doc.createElement("div");
  card.className = "wait-card";
  const spinner = doc.createElement("div");
  spinner.className = "wait-spinner";
  const heading = doc.createElement("h1");
  heading.textContent = "Đang tạo bản PDF";
  const note = doc.createElement("p");
  note.textContent =
    "Đang lưu nháp và chuyển file Word sang PDF. Lần đầu sau khi máy chủ khởi động có thể mất khoảng 20–30 giây.";
  const time = doc.createElement("p");
  time.className = "wait-time";
  time.textContent = "Đã chờ 0 giây";
  card.append(spinner, heading, note, time);

  const page = doc.createElement("div");
  page.className = "wait";
  page.append(card);
  doc.body.textContent = "";
  doc.body.style.margin = "0";
  doc.body.append(page);

  const startedAt = Date.now();
  const timer = setInterval(() => {
    const seconds = Math.round((Date.now() - startedAt) / 1000);
    time.textContent = `Đã chờ ${seconds} giây`;
  }, 1000);
  return () => clearInterval(timer);
};

// pdf / word: { blob, fileName }; word is null when the Word file could not
// be had (then its button is left out).
const showPdfInTab = (tab, pdf, word) => {
  const doc = tab.document;
  const { fileName } = pdf;
  // Made by the tab itself, so the browser frees them when the tab closes
  const url = tab.URL.createObjectURL(pdf.blob);
  doc.title = fileName;
  doc.body.textContent = "";
  doc.body.style.cssText =
    "margin:0;height:100vh;display:flex;flex-direction:column;font-family:sans-serif";

  const bar = doc.createElement("div");
  bar.style.cssText =
    "display:flex;align-items:center;gap:12px;padding:8px 16px;background:#f1f5f9;border-bottom:1px solid #cbd5e1;font-size:14px";
  const name = doc.createElement("span");
  name.style.flex = "1";
  name.textContent = fileName;
  const link = doc.createElement("a");
  link.href = url;
  link.download = fileName;
  link.textContent = "Tải PDF";
  link.style.cssText =
    "padding:6px 14px;border-radius:6px;background:#2563eb;color:#fff;text-decoration:none";

  bar.append(name);

  // "Tải Word (.docx)": the Word file of the same saved draft
  if (word) {
    const wordLink = doc.createElement("a");
    wordLink.href = tab.URL.createObjectURL(word.blob);
    wordLink.download = word.fileName;
    wordLink.textContent = "Tải Word (.docx)";
    wordLink.style.cssText =
      "padding:5px 14px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;text-decoration:none";
    bar.append(wordLink);
  }
  bar.append(link);

  const frame = doc.createElement("iframe");
  frame.src = url;
  frame.title = fileName;
  frame.style.cssText = "flex:1;width:100%;border:0";
  doc.body.append(bar, frame);
};

// A draft (as saved now) as a file: { blob, fileName }
const fetchDraftFile = async (id, kind, fallbackName) => {
  const res = await api.get(`/bulletins/${id}/${kind}`, {
    responseType: "blob",
  });
  return { blob: res.data, fileName: fileNameOf(res, fallbackName) };
};

// Save a file to the user's computer (a download)
const downloadFile = ({ blob, fileName }) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
  const [isPublishing, setIsPublishing] = useState(false);
  // Number the bulletin would get if issued now: { year, number }
  const [expectedNumber, setExpectedNumber] = useState(null);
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
    const controller = new AbortController();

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
      // The newest MAX time (as in "Chụp từ bản đồ") is a provisional image
      // time; without it (slow or failed) the image time stays empty
      const [res, times] = await Promise.all([
        api.get("/bulletin-templates/current"),
        fetchProductTimes(LATEST_TIME_PRODUCT, {
          timeoutMs: LATEST_TIME_WAIT_MS,
          signal: controller.signal,
        }).catch(() => null),
      ]);
      if (isCancelled) return;
      const start = initialValues(res.data.fields, times?.at(-1));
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
      controller.abort();
    };
  }, [routeId, draftId, user.id, attach, schedule]);

  // Change several fields at once: changes = { key: newValue, ... }
  const handleChanges = (changes) => {
    const next = { ...values, ...changes };
    const changedKeys = Object.keys(changes);
    // The issue time follows the image time (15 minutes after it) while it
    // still holds the provisional value: empty, or 15 minutes after the old
    // image time (or anything while the old image time was incomplete)
    for (const field of template.fields) {
      const imageKey = afterFieldOf(field);
      if (!changedKeys.includes(imageKey) || changedKeys.includes(field.key)) {
        continue;
      }
      const oldAuto = timeAfterImage(values[imageKey]);
      const newAuto = timeAfterImage(next[imageKey]);
      const isProvisional =
        isEmpty(values[field.key]) ||
        oldAuto === null ||
        values[field.key] === oldAuto;
      if (newAuto && isProvisional) {
        next[field.key] = newAuto;
        changedKeys.push(field.key);
      }
    }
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
      downloadFile(await fetchDraftFile(id, "docx", "ban-tin.docx"));
    } catch (error) {
      notify.error(await blobErrorMessage(error, "Không tải được file Word."));
    }
  };

  // "Xem thử PDF": save first (the PDF is made from the saved draft), then
  // show it in a new tab. The tab is opened at the click, before any wait,
  // or the browser would block it as a pop-up.
  const handlePreviewPdf = async () => {
    const tab = window.open("", "_blank");
    const stopWait = tab ? showWaitInTab(tab) : () => {};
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
      // The Word file is asked for at the same time (it is quick), so both
      // come from the same saved draft. Without it the PDF is still shown.
      const [pdf, word] = await Promise.all([
        fetchDraftFile(draftId, "pdf", "ban-tin.pdf"),
        fetchDraftFile(draftId, "docx", "ban-tin.docx").catch(() => null),
      ]);
      if (tab && !tab.closed) {
        showPdfInTab(tab, pdf, word);
      } else {
        // No tab (blocked, or closed while waiting): download the PDF
        // instead (a tab opened after the wait would be blocked)
        downloadFile(pdf);
      }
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
      stopWait();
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

  // Expected number for the issue day's year (numbers restart each year).
  // Only a hint: the real number is given when the bulletin is issued.
  const issueYear = issueDay ? issueDay.getFullYear() : null;
  useEffect(() => {
    if (!issueYear) return;
    let isCancelled = false;
    api
      .get("/bulletins/next-number", { params: { year: issueYear } })
      .then((res) => {
        if (!isCancelled) {
          setExpectedNumber({
            year: res.data.year,
            number: res.data.nextNumber,
          });
        }
      })
      .catch((error) => console.error("Lỗi khi lấy số dự kiến", error));
    return () => {
      isCancelled = true;
    };
  }, [issueYear]);
  // Shown only when it belongs to the year on screen
  const shownNumber =
    expectedNumber && expectedNumber.year === issueYear
      ? expectedNumber.number
      : null;

  // What each system-filled field shows, by its "autoFill" source
  const autoTexts = {
    "issue.number":
      shownNumber !== null ? `${shownNumber} (dự kiến)` : "Cấp khi ban hành",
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
        data-field={field.key}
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

  // Show the errors of these fields and scroll to the first one
  const showFieldErrors = (keys) => {
    setTouched((prev) => {
      const next = { ...prev };
      for (const key of keys) next[key] = true;
      return next;
    });
    document
      .querySelector(`[data-field="${keys[0]}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  // "Ban hành" (step 5.2): check in the browser first, confirm with the
  // number it would get, save the latest values, then publish. The server
  // checks everything again and gives the real number.
  const handlePublish = async () => {
    const wrongKeys = template.fields
      .filter((f) => validateField(resolveField(f).field, values))
      .map((f) => f.key);
    if (wrongKeys.length > 0) {
      showFieldErrors(wrongKeys);
      notify.error(
        `Còn ${wrongKeys.length} ô chưa hợp lệ, hãy sửa trước khi ban hành.`,
      );
      return;
    }
    const issueTime = values[issueField.key];
    const minutesLeft = minutesToIssue(issueDay, issueTime);
    if (Math.abs(minutesLeft) > MAX_ISSUE_GAP_MINUTES) {
      showFieldErrors([afterRule.field, issueField.key]);
      notify.error(
        `Giờ phát tin phải cách giờ hiện tại không quá ${MAX_ISSUE_GAP_MINUTES} phút, hãy kiểm tra lại Giờ ảnh và Giờ phát tin`,
      );
      return;
    }

    // Number asked again at the click (someone may have issued meanwhile)
    let number;
    try {
      const res = await api.get("/bulletins/next-number", {
        params: { year: issueYear },
      });
      number = res.data.nextNumber;
    } catch (error) {
      notify.error(
        error.response?.data?.message ||
          "Không lấy được số bản tin, hãy thử lại.",
      );
      return;
    }
    const lateNote =
      minutesLeft < 0
        ? ` Giờ phát tin ${issueTime} đã qua, bản tin sẽ được ghi là ban hành muộn.`
        : "";
    const isConfirmed = await confirm({
      title: "Ban hành bản tin?",
      message: `Bản tin sẽ mang số ${number}/${issueYear}.${lateNote}`,
      confirmText: "Ban hành",
    });
    if (!isConfirmed) return;

    setIsPublishing(true);
    try {
      // The server publishes the saved draft: send the latest values first
      if (!(await autosave.saveNow())) {
        notify.error(
          "Chưa lưu được nháp lên máy chủ nên chưa ban hành được. Hãy thử lại.",
        );
        setIsPublishing(false);
        return;
      }
      const res = await api.post(`/bulletins/${draftId}/publish`);
      autosave.cancel();
      removeLocalDraft(user.id, draftId);
      const { bulletinNumber, bulletinYear, warning } = res.data;
      // The toast stays visible on the list page
      notify.success(
        `Đã ban hành bản tin số ${bulletinNumber}/${bulletinYear}` +
          (warning ? ` (${warning.toLowerCase()})` : ""),
      );
      navigate("/bulletins");
    } catch (error) {
      const data = error.response?.data;
      if (data?.errors?.length) showFieldErrors(data.errors.map((e) => e.key));
      notify.error(
        data?.message || "Không ban hành được bản tin, hãy thử lại.",
      );
      setIsPublishing(false);
    }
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
              disabled={!template || isDeleting || isPublishing}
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
              disabled={
                !template ||
                !canSave ||
                autosave.status === "saving" ||
                isPublishing
              }
              title={canSave ? undefined : "Nhập ít nhất một trường trước"}
              className={headerButtonClass}
            >
              <Save size={16} />
              Lưu nháp
            </button>
            <button
              type="button"
              onClick={handlePreviewPdf}
              disabled={!template || !draftId || isPreviewing || isPublishing}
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
            {/* "và gửi mail" comes back when mail is sent (chosen 09/12/2026) */}
            <button
              type="button"
              onClick={handlePublish}
              disabled={!template || !draftId || isPublishing}
              title={draftId ? undefined : "Nhập ít nhất một trường trước"}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-[13px] font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isPublishing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Send size={16} />
              )}
              {isPublishing ? "Đang ban hành…" : "Ban hành"}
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
              // No edits while publishing: the server publishes what was
              // saved at the click
              inert={isPublishing}
              className={`flex flex-col gap-4 ${isPublishing ? "opacity-60" : ""}`}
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
                  // Expected number; the draft's Word/PDF keep "…" (09/12/2026)
                  bulletinNumber: shownNumber,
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
