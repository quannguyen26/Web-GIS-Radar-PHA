import React, { useRef, useState } from "react";
import FieldShell from "./FieldShell";
import { chipClass, inputClass } from "./fieldStyles";
import { isEmpty } from "../../lib/bulletinForm";

// Single choice: one button per option, plus "Nhập khác" (when the field has
// allowCustom) that opens a text box. Typed text is stored as is and is not
// added to the options (spec: typed sentences are not saved as choices).
const SelectField = ({ field, value, error, onChange }) => {
  const options = field.options || [];
  const isOption = options.some((o) => o.value === value);
  // Typing mode: starts on when the value is not one of the options
  const [isCustom, setIsCustom] = useState(!isEmpty(value) && !isOption);
  const inputRef = useRef(null);

  const pickOption = (optionValue) => {
    setIsCustom(false);
    onChange(optionValue);
  };

  // Keep the current text so the author can edit a ready-made sentence
  const startCustom = () => {
    setIsCustom(true);
    // Focus the text box once React has drawn it
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <FieldShell label={field.label} error={error}>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const isChosen = !isCustom && value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={isChosen}
              onClick={() => pickOption(o.value)}
              className={chipClass(isChosen)}
            >
              {o.label}
            </button>
          );
        })}
        {field.allowCustom && (
          <button
            type="button"
            aria-pressed={isCustom}
            onClick={startCustom}
            className={chipClass(isCustom)}
          >
            Nhập khác
          </button>
        )}
      </div>
      {isCustom && (
        <input
          ref={inputRef}
          id={`field-${field.key}`}
          type="text"
          aria-label={`${field.label} (nhập khác)`}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          className={inputClass(!!error)}
        />
      )}
    </FieldShell>
  );
};

export default SelectField;
