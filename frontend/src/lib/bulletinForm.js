import {
  bulletinFormLayouts,
  OTHER_SECTION_TITLE,
} from "./config/bulletinFormLayout";

// Split the template's fields into the sections of its form layout.
// Keys the template does not have are skipped; fields no section lists
// go to a last "Khác" section.
export const groupFieldsIntoSections = (template) => {
  const layout = bulletinFormLayouts[template.code] || [];
  const fieldsByKey = new Map(template.fields.map((f) => [f.key, f]));
  const placedKeys = new Set();

  const sections = layout.map((section) => {
    const fields = section.keys
      .map((key) => fieldsByKey.get(key))
      .filter(Boolean);
    fields.forEach((f) => placedKeys.add(f.key));
    return { title: section.title, fields };
  });

  const others = template.fields.filter((f) => !placedKeys.has(f.key));
  if (others.length > 0) {
    sections.push({ title: OTHER_SECTION_TITLE, fields: others });
  }
  return sections;
};

// True when a value counts as not filled in (drafts may miss any field)
export const isEmpty = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

// "từ 30 đến 65" from the field's min/max; also used in the field label
export const describeRange = (field) => {
  const hasMin = field.min !== undefined;
  const hasMax = field.max !== undefined;
  if (hasMin && hasMax) return `từ ${field.min} đến ${field.max}`;
  if (hasMin) return `từ ${field.min} trở lên`;
  if (hasMax) return `từ ${field.max} trở xuống`;
  return "";
};

// Number field checks (integer, min, max); returns a message or null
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

// Multiselect checks (minItems, maxItems); returns a message or null
const checkItems = (field, value) => {
  if (!Array.isArray(value)) return "Phải là một danh sách";
  if (field.minItems !== undefined && value.length < field.minItems) {
    return `Chọn ít nhất ${field.minItems} mục`;
  }
  if (field.maxItems !== undefined && value.length > field.maxItems) {
    return `Chọn nhiều nhất ${field.maxItems} mục`;
  }
  return null;
};

// Stored formats: time "HH:mm", datetime "YYYY-MM-DDTHH:mm"
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

// Time and datetime checks (format, minuteStep); returns a message or null
const checkTime = (field, value) => {
  const isDatetime = field.type === "datetime";
  const pattern = isDatetime ? DATETIME_PATTERN : TIME_PATTERN;
  if (typeof value !== "string" || !pattern.test(value)) {
    return isDatetime ? "Chưa đủ giờ, phút và ngày" : "Chưa đủ giờ và phút";
  }
  const minute = Number(value.slice(-2));
  if (field.minuteStep && minute % field.minuteStep !== 0) {
    return `Phút phải theo bước ${field.minuteStep}`;
  }
  return null;
};

// Today in the browser's time zone, as "YYYY-MM-DD"
const todayString = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// A time ("HH:mm", taken as today) or datetime value as "YYYY-MM-DDTHH:mm"
const toDatetime = (value) =>
  value.includes("T") ? value : `${todayString()}T${value}`;

// Checks between two fields, by the "check" name used in fields.json
const RULE_CHECKS = {
  lessOrEqual: (value, other) => value <= other,
  subsetOf: (value, other) => value.every((item) => other.includes(item)),
  after: (value, other) => toDatetime(value) > toDatetime(other),
};

// The field's rules against the other fields; first broken rule's message
const checkRules = (field, value, values) => {
  for (const rule of field.rules || []) {
    const check = RULE_CHECKS[rule.check];
    const other = values[rule.field];
    // Unknown check, or the other field is empty (its own check reports it)
    if (!check || isEmpty(other)) continue;
    if (!check(value, other)) return rule.message;
  }
  return null;
};

// Type-specific checks; other types (text, select...) only need "required"
const TYPE_CHECKS = {
  number: checkNumber,
  multiselect: checkItems,
  time: checkTime,
  datetime: checkTime,
};

// Error message of one field for the form, or null when it is fine.
// values: every field's current value, by key (needed for the rules).
export const validateField = (field, values) => {
  // Filled by the system, so the author has nothing to fix
  if (field.autoFill && !field.editable) return null;

  const value = values[field.key];
  if (isEmpty(value)) {
    return field.required ? "Không được để trống" : null;
  }

  const typeCheck = TYPE_CHECKS[field.type];
  const typeError = typeCheck ? typeCheck(field, value) : null;
  return typeError || checkRules(field, value, values);
};
