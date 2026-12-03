import { buildWarningAreaTexts } from "./communes";

const pad = (n) => String(n).padStart(2, "0");

// Day and month as in Vietnamese official documents (Nghị định 30/2020):
// days below 10 and months 1, 2 take a leading zero ("05 tháng 02").
const formatDay = (day) => pad(day);
const formatMonth = (month) => (month <= 2 ? pad(month) : String(month));

// "HH:mm" or "YYYY-MM-DDTHH:mm" -> parts, or null while incomplete
const TIME_PATTERN = /^(\d{2}):(\d{2})$/;
const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const timeParts = (value) => {
  const m = TIME_PATTERN.exec(value ?? "");
  return m ? { hour: m[1], minute: m[2] } : null;
};

const datetimeParts = (value) => {
  const m = DATETIME_PATTERN.exec(value ?? "");
  if (!m) return null;
  return {
    year: m[1],
    month: formatMonth(Number(m[2])),
    day: formatDay(Number(m[3])),
    hour: m[4],
    minute: m[5],
  };
};

const dateParts = (date) =>
  date
    ? {
        day: formatDay(date.getDate()),
        month: formatMonth(date.getMonth() + 1),
        year: String(date.getFullYear()),
      }
    : null;

// Text of a one-value field, or null when empty
const plainText = (field, value) => {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) {
    const labels = value.map(
      (v) => field.options?.find((o) => o.value === v)?.label ?? v,
    );
    return labels.length > 0 ? labels.join(", ") : null;
  }
  if (field.options && field.type === "direction") {
    return field.options.find((o) => o.value === value)?.label ?? null;
  }
  const text = String(value).trim();
  return text === "" ? null : text;
};

// Placeholder number -> text to print, from the template fields and the
// form values (spec "Trường mẫu" {1}-{28}). A missing entry or null means
// "not filled yet". Fields with several placeholders ({ hour: 6, ... }) get
// one text per part. The signature and the radar image are pictures, so
// they are left to the document layout.
// context: { issueDay: Date|null, userFullName, bulletinNumber }
export const buildPlaceholderTexts = (template, values, context) => {
  const texts = {};
  const valueOf = (field) => {
    // "field.imageTime": copied from another field (observation time)
    if (field.autoFill?.startsWith("field.")) {
      return values[field.autoFill.slice("field.".length)];
    }
    return values[field.key];
  };

  for (const field of template.fields) {
    const value = valueOf(field);
    const multi = field.placeholders;

    if (field.type === "communes" && multi) {
      // Province order borrowed from another field's options ({9})
      const source = template.fields.find((f) => f.key === field.provincesFrom);
      const provinceOrder = (source?.options || []).map((o) => o.value);
      const { communes, wholeProvinces } = buildWarningAreaTexts(
        value,
        provinceOrder,
        null, // whole provinces are already stored as such
      );
      texts[multi.communes] = communes || null;
      texts[multi.wholeProvinces] = wholeProvinces || null;
      continue;
    }

    if (multi) {
      let parts = null;
      if (field.autoFill === "issue.date") parts = dateParts(context.issueDay);
      else if (field.type === "datetime") parts = datetimeParts(value);
      else if (field.type === "time")
        parts = timeParts(value) ?? datetimeParts(value);
      for (const [part, number] of Object.entries(multi)) {
        texts[number] = parts?.[part] ?? null;
      }
      continue;
    }

    if (field.placeholder === undefined) continue;
    if (field.autoFill === "issue.number") {
      texts[field.placeholder] = context.bulletinNumber ?? null;
    } else if (field.autoFill === "user.fullName") {
      texts[field.placeholder] = context.userFullName || null;
    } else if (field.type !== "signature" && field.type !== "image") {
      texts[field.placeholder] = plainText(field, value);
    }
  }
  return texts;
};
