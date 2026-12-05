// Texts printed in a bulletin docx, keyed by the tags of the docx template
// (spec "File docx mẫu"). Same wording as the web preview: keep in step with
// frontend/src/lib/bulletinPlaceholders.js, buildWarningAreaTexts in
// frontend/src/lib/communes.js and placeAfter in frontend/src/lib/bulletinForm.js.

// Printed where a field is not filled yet (drafts), as in the preview
export const MISSING = "…";

const pad = (n) => String(n).padStart(2, "0");

// Day and month as in Vietnamese official documents (Nghị định 30/2020):
// days below 10 and months 1, 2 take a leading zero ("05 tháng 02").
const formatDay = (day) => pad(day);
const formatMonth = (month) => (month <= 2 ? pad(month) : String(month));

const TIME_PATTERN = /^(\d{2}):(\d{2})$/;
const DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

// "HH:mm" -> { hour, minute } (numbers), or null while incomplete
const parseTime = (value) => {
  const m = TIME_PATTERN.exec(typeof value === "string" ? value : "");
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
};

// "YYYY-MM-DDTHH:mm" -> { year, month, day, hour, minute }, or null
const parseDatetime = (value) => {
  const m = DATETIME_PATTERN.exec(typeof value === "string" ? value : "");
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  return { year, month, day, hour, minute };
};

/**
 * Issue day of a bulletin: the image day, or the next day when the issue time
 * is not later than the image time (image 23:50 -> issued 00:10 next day).
 * Returns { year, month, day } (numbers), or null while either is incomplete.
 */
export const issueDateOf = (issueTime, imageTime) => {
  const time = parseTime(issueTime);
  const image = parseDatetime(imageTime);
  if (!time || !image) return null;
  const isNextDay =
    time.hour * 60 + time.minute <= image.hour * 60 + image.minute;
  // UTC only for day arithmetic, so the server's time zone plays no part
  const date = new Date(
    Date.UTC(image.year, image.month - 1, image.day + (isNextDay ? 1 : 0)),
  );
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
};

/**
 * Issue time and image time of a bulletin: the issue time is the field with
 * an "after" rule (fields.json), the image time is the field that rule names.
 * Returns { issueTime, imageTime } (raw values, may be undefined).
 */
export const issueAndImageTimes = (fields, values) => {
  const issueField = fields.find((f) =>
    f.rules?.some((rule) => rule.check === "after"),
  );
  const rule = issueField?.rules.find((r) => r.check === "after");
  return {
    issueTime: issueField ? values[issueField.key] : undefined,
    imageTime: rule ? values[rule.field] : undefined,
  };
};

// Text of one part of a date/time ("05", "12", "2026", "14", "00")
const formatPart = (part, n) => {
  if (part === "day") return formatDay(n);
  if (part === "month") return formatMonth(n);
  if (part === "year") return String(n);
  return pad(n); // hour, minute
};

// Tag of one part of a multi-placeholder field:
// issueDate + day -> issueDay, imageTime + hour -> imageHour
const partTag = (key, part) =>
  key.replace(/(Date|Time)$/, "") + part[0].toUpperCase() + part.slice(1);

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

// Vietnamese alphabetical order (Đ after D, accents handled)
const compareVi = (a, b) => a.localeCompare(b, "vi");

/**
 * Warning areas sentence, {21} and {22} joined by "; ":
 * "Tuần Giáo, Mường Ảng (Điện Biên); các xã phường thuộc tỉnh Lai Châu".
 * value: { communes: [{ province, name }], wholeProvinces: [province] }.
 * provinceOrder: provinces in template order; unknown ones come last.
 * Returns "" when nothing is chosen.
 */
export const warningAreasText = (value, provinceOrder) => {
  const communes = Array.isArray(value?.communes) ? value.communes : [];
  const wholeProvinces = Array.isArray(value?.wholeProvinces)
    ? value.wholeProvinces
    : [];
  const used = new Set([...communes.map((c) => c.province), ...wholeProvinces]);
  const ordered = [
    ...provinceOrder.filter((p) => used.has(p)),
    ...[...used].filter((p) => !provinceOrder.includes(p)),
  ];

  const partParts = [];
  const wholeNames = [];
  for (const province of ordered) {
    if (wholeProvinces.includes(province)) {
      wholeNames.push(province);
      continue;
    }
    const names = communes
      .filter((c) => c.province === province)
      .map((c) => c.name)
      .sort(compareVi);
    if (names.length > 0) partParts.push(`${names.join(", ")} (${province})`);
  }

  const sentences = [];
  if (partParts.length > 0) sentences.push(partParts.join("; "));
  if (wholeNames.length > 0) {
    sentences.push(`các xã phường thuộc tỉnh ${wholeNames.join(", ")}`);
  }
  return sentences.join("; ");
};

/**
 * Texts of every text tag of the docx template (pictures are handled apart).
 * fields: the template's field description; values: the draft's fieldValues.
 * context: { bulletinNumber, authorName, docSymbol, placeName } (null/"" =
 * not known yet). Missing values print "…"; an optional field left empty
 * prints nothing, and when filled it gets a leading space (in the template
 * it follows the previous word directly: "Lúc 14h00’{intro} trên…").
 */
export const buildDocxTexts = (fields, values, context) => {
  const orMissing = (text) => text || MISSING;
  const texts = {
    docSymbol: orMissing(context.docSymbol),
    placeName: orMissing(context.placeName),
  };
  const { issueTime, imageTime } = issueAndImageTimes(fields, values);
  const issueDate = issueDateOf(issueTime, imageTime);

  // "field.imageTime": copied from another field (observation time)
  const valueOf = (field) =>
    field.autoFill?.startsWith("field.")
      ? values[field.autoFill.slice("field.".length)]
      : values[field.key];

  for (const field of fields) {
    const value = valueOf(field);

    if (field.type === "communes") {
      const source = fields.find((f) => f.key === field.provincesFrom);
      const order = (source?.options || []).map((o) => o.value);
      texts[field.key] = orMissing(warningAreasText(value, order));
    } else if (field.placeholders) {
      let parts = null;
      if (field.autoFill === "issue.date") parts = issueDate;
      else if (field.type === "datetime") parts = parseDatetime(value);
      else if (field.type === "time") {
        parts = parseTime(value) ?? parseDatetime(value);
      }
      for (const part of Object.keys(field.placeholders)) {
        const n = parts?.[part];
        texts[partTag(field.key, part)] =
          n === undefined ? MISSING : formatPart(part, n);
      }
    } else if (field.autoFill === "issue.number") {
      texts[field.key] = orMissing(context.bulletinNumber?.toString());
    } else if (field.autoFill === "user.fullName") {
      texts[field.key] = orMissing(context.authorName);
    } else if (field.type !== "signature" && field.type !== "image") {
      const text = plainText(field, value);
      if (field.required === false) texts[field.key] = text ? ` ${text}` : "";
      else texts[field.key] = orMissing(text);
    }
  }
  return texts;
};
