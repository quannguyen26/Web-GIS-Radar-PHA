// Full check of a bulletin's content when publishing (spec "Ban hành": the
// backend checks again every rule of the form, midnight and 30-minute rule
// included). Same rules and messages as validateField in
// frontend/src/lib/bulletinForm.js: keep the two in step.

// True when a value counts as not filled in. A warning-areas value with
// nothing chosen counts as empty too (the form stores it as undefined).
const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0) ||
  (value?.communes?.length === 0 && value?.wholeProvinces?.length === 0);

const describeRange = (field) => {
  const hasMin = field.min !== undefined;
  const hasMax = field.max !== undefined;
  if (hasMin && hasMax) return `từ ${field.min} đến ${field.max}`;
  if (hasMin) return `từ ${field.min} trở lên`;
  if (hasMax) return `từ ${field.max} trở xuống`;
  return "";
};

// Values a field may take: its own options, or those of the field named in
// optionsFrom / provincesFrom (e.g. "Tỉnh có Zmax" uses the 16 provinces)
const allowedValues = (field, fields) => {
  const sourceKey = field.optionsFrom || field.provincesFrom;
  const source = sourceKey ? fields.find((f) => f.key === sourceKey) : field;
  return (source?.options || []).map((option) => option.value);
};

const checkNumber = (field, value) => {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "Phải là một số";
  }
  if (field.integer && !Number.isInteger(value)) return "Phải là số nguyên";
  const tooSmall = field.min !== undefined && value < field.min;
  const tooBig = field.max !== undefined && value > field.max;
  if (tooSmall || tooBig) return `Phải ${describeRange(field)}`;
  return null;
};

const checkItems = (field, value, fields) => {
  if (!Array.isArray(value)) return "Phải là một danh sách";
  if (field.minItems !== undefined && value.length < field.minItems) {
    return `Chọn ít nhất ${field.minItems} mục`;
  }
  if (field.maxItems !== undefined && value.length > field.maxItems) {
    return `Chọn nhiều nhất ${field.maxItems} mục`;
  }
  const allowed = allowedValues(field, fields);
  if (value.some((item) => !allowed.includes(item))) {
    return "Có mục không nằm trong danh sách lựa chọn";
  }
  if (new Set(value).size !== value.length) return "Có mục bị chọn hai lần";
  return null;
};

// Stored formats: time "HH:mm", datetime "YYYY-MM-DDTHH:mm"
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

// True when "YYYY-MM-DD" is a real day (not 2026-02-31)
const isRealDay = (text) => {
  const [year, month, day] = text.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const checkTime = (field, value) => {
  const isDatetime = field.type === "datetime";
  const pattern = isDatetime ? DATETIME_PATTERN : TIME_PATTERN;
  if (typeof value !== "string" || !pattern.test(value)) {
    return isDatetime ? "Chưa đủ giờ, phút và ngày" : "Chưa đủ giờ và phút";
  }
  if (isDatetime && !isRealDay(value.slice(0, 10))) return "Ngày không hợp lệ";
  const minute = Number(value.slice(-2));
  if (field.minuteStep && minute % field.minuteStep !== 0) {
    return `Phút phải theo bước ${field.minuteStep}`;
  }
  return null;
};

// Select: one of the options, or any text when allowCustom
const checkSelect = (field, value, fields) => {
  if (typeof value !== "string") return "Phải là chữ";
  if (!field.allowCustom && !allowedValues(field, fields).includes(value)) {
    return "Không nằm trong danh sách lựa chọn";
  }
  return null;
};

// Direction: one of the 16 compass points
const checkDirection = (field, value, fields) =>
  allowedValues(field, fields).includes(value) ? null : "Hướng không hợp lệ";

const checkText = (field, value) =>
  typeof value === "string" ? null : "Phải là chữ";

// Warning areas: { communes: [{ province, name }], wholeProvinces: [province] }
// with provinces from the list of provincesFrom
const checkCommunes = (field, value, fields) => {
  const communes = value?.communes;
  const wholeProvinces = value?.wholeProvinces;
  if (!Array.isArray(communes) || !Array.isArray(wholeProvinces)) {
    return "Không hợp lệ";
  }
  const provinces = allowedValues(field, fields);
  const isGoodCommune = (commune) =>
    provinces.includes(commune?.province) &&
    typeof commune?.name === "string" &&
    commune.name.trim() !== "";
  if (!communes.every(isGoodCommune)) return "Có xã/phường không hợp lệ";
  if (!wholeProvinces.every((p) => provinces.includes(p))) {
    return "Có tỉnh không hợp lệ";
  }
  return null;
};

// Image: its shape is checked with the draft (checkDraftFieldValues) and its
// file by checkDraftImages; here only "required" matters
const TYPE_CHECKS = {
  number: checkNumber,
  multiselect: checkItems,
  time: checkTime,
  datetime: checkTime,
  select: checkSelect,
  direction: checkDirection,
  text: checkText,
  communes: checkCommunes,
};

const MINUTES_PER_DAY = 24 * 60;

const minutesOf = (value) => {
  const [hour, minute] = value.slice(-5).split(":").map(Number);
  return hour * 60 + minute;
};

// Gap in minutes from an image time to an issue time placed after it (on
// the image's day, or the next day when not later: 23:50 -> 00:10 = 20)
const gapAfter = (time, imageDatetime) => {
  const sameDayGap = minutesOf(time) - minutesOf(imageDatetime);
  return sameDayGap <= 0 ? sameDayGap + MINUTES_PER_DAY : sameDayGap;
};

// Checks between two fields, by the "check" name used in fields.json
const RULE_CHECKS = {
  lessThan: (value, other, rule) => (value < other ? null : rule.message),
  subsetOf: (value, other, rule) =>
    value.every((item) => other.includes(item)) ? null : rule.message,
  after: (value, other, rule) => {
    const gapMinutes = gapAfter(value, other);
    if (gapMinutes <= (rule.maxMinutes ?? MINUTES_PER_DAY)) return null;
    // Far gap = really before the image time (10:00 -> 09:50); else too late
    return gapMinutes > MINUTES_PER_DAY / 2
      ? rule.message
      : rule.maxMessage || rule.message;
  },
};

/**
 * Every problem of a bulletin's content, for publishing.
 * fields: the template's fields; values: the (cleaned) fieldValues.
 * Returns [{ key, label, message }], empty when the bulletin may be
 * published. Fields the system fills (number, date, signature...) are
 * skipped: the caller checks the signature apart.
 */
export const findPublishErrors = (fields, values) => {
  const errors = [];
  const add = (field, message) =>
    errors.push({ key: field.key, label: field.label, message });

  // Pass 1: each field alone
  for (const field of fields) {
    if (field.autoFill && !field.editable) continue;
    const value = values[field.key];
    if (isEmpty(value)) {
      if (field.required) add(field, "Không được để trống");
      continue;
    }
    const typeCheck = TYPE_CHECKS[field.type];
    const message = typeCheck ? typeCheck(field, value, fields) : null;
    if (message) add(field, message);
  }

  // Pass 2: rules between fields, only when both fields passed pass 1
  const failed = new Set(errors.map((error) => error.key));
  for (const field of fields) {
    const value = values[field.key];
    if (failed.has(field.key) || isEmpty(value)) continue;
    for (const rule of field.rules || []) {
      const check = RULE_CHECKS[rule.check];
      const other = values[rule.field];
      if (!check || failed.has(rule.field) || isEmpty(other)) continue;
      const message = check(value, other, rule);
      if (message) {
        add(field, message);
        break;
      }
    }
  }
  return errors;
};

/**
 * Content as it is published (spec, chosen 01/12/2026): typed texts lose
 * spaces at both ends; the title {5} is always upper case.
 * Returns a new object; the draft's own value is left as it is.
 */
export const cleanForPublish = (fields, values) => {
  const cleaned = { ...values };
  for (const field of fields) {
    const value = cleaned[field.key];
    if (typeof value !== "string") continue;
    const text = value.trim();
    cleaned[field.key] =
      field.key === "title" ? text.toLocaleUpperCase("vi") : text;
  }
  return cleaned;
};
