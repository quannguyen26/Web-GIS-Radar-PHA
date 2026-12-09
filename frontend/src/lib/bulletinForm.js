import {
  bulletinFormHiddenKeys,
  bulletinFormLayouts,
  OTHER_SECTION_TITLE,
} from "./config/bulletinFormLayout";

// Split the template's fields into the sections of its form layout.
// Keys the template does not have are skipped; hidden keys are left out;
// fields no section lists go to a last "Khác" section.
export const groupFieldsIntoSections = (template) => {
  const layout = bulletinFormLayouts[template.code] || [];
  const fieldsByKey = new Map(template.fields.map((f) => [f.key, f]));
  const placedKeys = new Set(bulletinFormHiddenKeys[template.code] || []);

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

const MINUTES_PER_DAY = 24 * 60;

// Minutes since midnight of the "HH:mm" at the end of a time/datetime value
const minutesOf = (value) => {
  const [hour, minute] = value.slice(-5).split(":").map(Number);
  return hour * 60 + minute;
};

// Places an issue time ("HH:mm") after an image time ("YYYY-MM-DDTHH:mm"):
// on the image's day, or the next day when it is not later (23:50 -> 00:10).
// Returns the issue day (Date) and the gap in minutes.
export const placeAfter = (time, imageDatetime) => {
  const sameDayGap = minutesOf(time) - minutesOf(imageDatetime);
  const isNextDay = sameDayGap <= 0;
  const day = new Date(`${imageDatetime.slice(0, 10)}T00:00`);
  if (isNextDay) day.setDate(day.getDate() + 1);
  const gapMinutes = isNextDay ? sameDayGap + MINUTES_PER_DAY : sameDayGap;
  return { day, gapMinutes };
};

// How long after the image time the issue time is first set (chosen
// 07/12/2026; the author may change it, within the 30-minute rule)
export const ISSUE_TIME_GAP_MINUTES = 15;

// Issue time may differ from the click by at most this much, either way
// (chosen 09/12/2026; same limit as backend bulletinPublishService)
export const MAX_ISSUE_GAP_MINUTES = 20;

// Minutes from now to the issue moment (negative = already passed).
// issueDay: Date of the issue day; time "HH:mm". Both are Vietnam time
// (UTC+7), counted the same way as the server, whatever the PC's zone.
export const minutesToIssue = (issueDay, time) => {
  const [hour, minute] = time.split(":").map(Number);
  const issueAt = Date.UTC(
    issueDay.getFullYear(),
    issueDay.getMonth(),
    issueDay.getDate(),
    hour - 7,
    minute,
  );
  return (issueAt - Date.now()) / 60000;
};

const pad = (n) => String(n).padStart(2, "0");

// "HH:mm" some minutes after an image time ("YYYY-MM-DDTHH:mm"), moved up to
// a 5-minute mark (issue time step); null while the image time is incomplete
export const timeAfterImage = (
  imageDatetime,
  minutes = ISSUE_TIME_GAP_MINUTES,
) => {
  if (!DATETIME_PATTERN.test(imageDatetime ?? "")) return null;
  const total =
    (Math.ceil((minutesOf(imageDatetime) + minutes) / 5) * 5) % MINUTES_PER_DAY;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};

// Issue day of an issue time placed after an image time, or null while
// either value is still incomplete
export const issueDayOf = (time, imageDatetime) =>
  TIME_PATTERN.test(time ?? "") && DATETIME_PATTERN.test(imageDatetime ?? "")
    ? placeAfter(time, imageDatetime).day
    : null;

// Checks between two fields, by the "check" name used in fields.json.
// Each returns the message to show, or null when the rule holds.
const RULE_CHECKS = {
  lessThan: (value, other, rule) => (value < other ? null : rule.message),
  subsetOf: (value, other, rule) =>
    value.every((item) => other.includes(item)) ? null : rule.message,
  after: (value, other, rule) => {
    if (!DATETIME_PATTERN.test(other)) return null; // image time not complete
    const { gapMinutes } = placeAfter(value, other);
    if (gapMinutes <= (rule.maxMinutes ?? MINUTES_PER_DAY)) return null;
    // Far gap = really before the image time (10:00 -> 09:50); else too late
    return gapMinutes > MINUTES_PER_DAY / 2
      ? rule.message
      : rule.maxMessage || rule.message;
  },
};

// The field's rules against the other fields; first broken rule's message
const checkRules = (field, value, values) => {
  for (const rule of field.rules || []) {
    const check = RULE_CHECKS[rule.check];
    const other = values[rule.field];
    // Unknown check, or the other field is empty (its own check reports it)
    if (!check || isEmpty(other)) continue;
    const message = check(value, other, rule);
    if (message) return message;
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
