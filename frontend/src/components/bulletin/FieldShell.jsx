import React from "react";

const labelClass = "text-xs font-semibold text-slate-700 dark:text-slate-300";

// Shared frame of one form field: label above, control, error below.
// htmlFor: id of a single input, so clicking the label focuses it.
// Without it (a group of buttons or chips) the frame becomes a named group.
const FieldShell = ({ label, htmlFor, error, children }) => {
  return (
    <div
      className="flex flex-col gap-1.5"
      role={htmlFor ? undefined : "group"}
      aria-label={htmlFor ? undefined : label}
    >
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {label}
        </label>
      ) : (
        <span className={labelClass}>{label}</span>
      )}
      {children}
      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default FieldShell;
