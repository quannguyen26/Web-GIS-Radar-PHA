import React, { useEffect, useState } from "react";
import { AlertCircle, Loader2, Send } from "lucide-react";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import BulletinField from "../components/bulletin/BulletinField";
import BulletinPreview from "../components/bulletin/preview/BulletinPreview";
import { buildPlaceholderTexts } from "../lib/bulletinPlaceholders";
import {
  groupFieldsIntoSections,
  isEmpty,
  issueDayOf,
  validateField,
} from "../lib/bulletinForm";

const pad = (n) => String(n).padStart(2, "0");

// A Date as "dd/mm/yyyy"
const formatDate = (d) =>
  `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

// Next 5-minute mark after now as "HH:mm" (spec: issue time is auto-filled
// with the next 5-minute mark and the author may change it)
const next5Minutes = () => {
  const d = new Date();
  d.setSeconds(0, 0);
  d.setMinutes(Math.floor(d.getMinutes() / 5) * 5 + 5);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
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

// Short inputs and system-filled boxes take half a row (two per row)
const isHalfWidth = (field) =>
  field.type === "number" ||
  field.type === "time" ||
  (field.autoFill && !field.editable);

// Header buttons of the design; they work from later steps
const LATER_BUTTONS = ["Xóa nháp", "Lưu nháp", "Xem thử PDF"];

// Compose page (step 2.7): form generated from the template's field list.
// Not saved to the server yet (auto-save is step 2.11).
const BulletinCompose = () => {
  const { user } = useAuth();
  const [template, setTemplate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [values, setValues] = useState({});
  // Keys the author has changed: only those show their error for now
  const [touched, setTouched] = useState({});

  // Load the active template for the user's organization type
  useEffect(() => {
    let isCancelled = false;
    const loadTemplate = async () => {
      try {
        const res = await api.get("/bulletin-templates/current");
        if (!isCancelled) {
          setTemplate(res.data);
          setValues(initialValues(res.data.fields));
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(
            error.response?.data?.message || "Không tải được mẫu bản tin.",
          );
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };
    loadTemplate();
    return () => {
      isCancelled = true;
    };
  }, []);

  const handleChange = (key, newValue) => {
    setValues((prev) => {
      const next = { ...prev, [key]: newValue };
      // A field whose options come from this one (Tỉnh có Zmax from Tỉnh có
      // mưa dông) drops the items that are no longer offered
      for (const field of template.fields) {
        if (field.optionsFrom === key && Array.isArray(next[field.key])) {
          const offered = Array.isArray(newValue) ? newValue : [];
          next[field.key] = next[field.key].filter((item) =>
            offered.includes(item),
          );
        }
      }
      return next;
    });
    setTouched((prev) => {
      const next = { ...prev, [key]: true };
      // Fields with a rule against this one are checked again too, so an
      // auto-filled issue time shows its error when the image time moves
      for (const field of template.fields) {
        const dependsOnKey = (field.rules || []).some((r) => r.field === key);
        if (dependsOnKey && !isEmpty(values[field.key])) next[field.key] = true;
      }
      return next;
    });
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
    "user.signature": "Ảnh chữ ký theo tài khoản (tải lên ở bước 3.3)",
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
        />
      </div>
    );
  };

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
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {template.name}
              </p>
            )}
          </div>
          {/* Buttons of the design, disabled until their steps are done */}
          <div className="flex flex-wrap gap-2.5">
            {LATER_BUTTONS.map((label) => (
              <button
                key={label}
                type="button"
                disabled
                title="Làm ở bước sau"
                className="min-h-11 cursor-not-allowed rounded-xl border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-900 opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              disabled
              title="Làm ở bước sau"
              className="inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-xl bg-indigo-600 px-5 text-[13px] font-bold text-white opacity-50"
            >
              <Send size={16} />
              Ban hành và gửi mail
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="mt-5 flex items-center justify-center gap-2 p-10 text-[13px] text-slate-500 dark:text-slate-400">
            <Loader2 size={18} className="animate-spin" />
            <span>Đang tải mẫu bản tin...</span>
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
                signatureText="Ảnh chữ ký theo tài khoản (tải lên ở bước 3.3)"
              />
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulletinCompose;
