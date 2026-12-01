import React from "react";
import FieldShell from "./FieldShell";
import { inputClass } from "./fieldStyles";

// Number input; empty text is stored as null, anything else as a number.
const NumberField = ({ field, value, error, onChange }) => {
  const id = `field-${field.key}`;

  const handleChange = (e) => {
    const text = e.target.value;
    // Arrow keys / spin buttons send an input event without "inputType"
    // (typing and pasting have one): on an empty box start from spinStart
    const isSpin = !e.nativeEvent.inputType;
    if (value == null && isSpin && field.spinStart !== undefined) {
      onChange(field.spinStart);
      return;
    }
    onChange(text === "" ? null : Number(text));
  };

  return (
    <FieldShell label={field.label} htmlFor={id} error={error}>
      <input
        id={id}
        type="number"
        inputMode={field.integer ? "numeric" : "decimal"}
        step={field.integer ? 1 : "any"}
        min={field.min}
        max={field.max}
        value={value ?? ""}
        onChange={handleChange}
        aria-invalid={!!error}
        className={inputClass(!!error)}
      />
    </FieldShell>
  );
};

export default NumberField;
