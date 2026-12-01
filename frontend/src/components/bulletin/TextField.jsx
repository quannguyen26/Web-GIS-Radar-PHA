import React, { useState } from "react";
import FieldShell from "./FieldShell";
import { inputClass, textareaClass } from "./fieldStyles";
import { isEmpty } from "../../lib/bulletinForm";

// Text input; a multi-line box when the field has "multiline": true.
// An optional multi-line field (e.g. Lời dẫn) is hidden behind a
// "Thêm ..." checkbox, as in the design; unticking clears its text.
const TextField = ({ field, value, error, onChange }) => {
  const id = `field-${field.key}`;
  const Control = field.multiline ? "textarea" : "input";
  const makeClass = field.multiline ? textareaClass : inputClass;
  const isOptionalLong = field.multiline && !field.required;
  const [isOpen, setIsOpen] = useState(!isEmpty(value));

  const control = (
    <Control
      id={id}
      type={field.multiline ? undefined : "text"}
      rows={field.multiline ? 4 : undefined}
      aria-label={isOptionalLong ? field.label : undefined}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={!!error}
      className={makeClass(!!error)}
    />
  );

  if (!isOptionalLong) {
    return (
      <FieldShell label={field.label} htmlFor={id} error={error}>
        {control}
      </FieldShell>
    );
  }

  const toggle = () => {
    if (isOpen) onChange("");
    setIsOpen(!isOpen);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={isOpen}
          onChange={toggle}
          className="h-4.5 w-4.5 accent-indigo-600"
        />
        <span>Thêm {field.label.toLowerCase()}</span>
      </label>
      {isOpen && control}
      {error && (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
};

export default TextField;
