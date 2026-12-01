import React from "react";
import FieldShell from "./FieldShell";
import { inputClass } from "./fieldStyles";

const pad = (n) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, h) => pad(h));

// Minutes that follow the field's step, e.g. step 10 → 00, 10, ..., 50
const minutesFor = (step) =>
  Array.from({ length: Math.ceil(60 / step) }, (_, i) => pad(i * step));

// Stored value → { date, hour, minute }; missing parts are "".
// time: "HH:mm"; datetime: "YYYY-MM-DDTHH:mm"
const splitValue = (value, isDatetime) => {
  const text = typeof value === "string" ? value : "";
  const [date, time] = isDatetime
    ? text.includes("T")
      ? text.split("T")
      : ["", ""]
    : ["", text];
  const [hour = "", minute = ""] = (time || "").split(":");
  return { date: date || "", hour, minute };
};

// Parts → stored value; null when nothing is chosen. A half-filled value
// (e.g. ":10") is kept so validateField reports "Chưa đủ giờ và phút".
const joinParts = ({ date, hour, minute }, isDatetime) => {
  if (!date && !hour && !minute) return null;
  const time = `${hour}:${minute}`;
  return isDatetime ? `${date}T${time}` : time;
};

// Time ("time") or time + date ("datetime") with hour and minute dropdowns,
// so the clock is always 24h and minutes always follow minuteStep.
const TimeField = ({ field, value, error, onChange }) => {
  const isDatetime = field.type === "datetime";
  const parts = splitValue(value, isDatetime);
  const update = (key, partValue) =>
    onChange(joinParts({ ...parts, [key]: partValue }, isDatetime));

  // A minute off the step (old draft) stays visible; the form flags it
  const stepMinutes = minutesFor(field.minuteStep || 1);
  const minutes =
    parts.minute && !stepMinutes.includes(parts.minute)
      ? [...stepMinutes, parts.minute].sort()
      : stepMinutes;
  const controlClass = inputClass(!!error);

  return (
    <FieldShell label={field.label} error={error}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-20">
          <select
            aria-label={`${field.label}: giờ`}
            value={parts.hour}
            onChange={(e) => update("hour", e.target.value)}
            aria-invalid={!!error}
            className={controlClass}
          >
            <option value="">--</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
        <span aria-hidden="true" className="text-sm font-semibold">
          h
        </span>
        <div className="w-20">
          <select
            aria-label={`${field.label}: phút`}
            value={parts.minute}
            onChange={(e) => update("minute", e.target.value)}
            aria-invalid={!!error}
            className={controlClass}
          >
            <option value="">--</option>
            {minutes.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        {isDatetime && (
          <>
            <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Ngày
            </span>
            <div className="w-44">
              <input
                type="date"
                aria-label={`${field.label}: ngày`}
                value={parts.date}
                onChange={(e) => update("date", e.target.value)}
                aria-invalid={!!error}
                className={controlClass}
              />
            </div>
          </>
        )}
      </div>
    </FieldShell>
  );
};

export default TimeField;
