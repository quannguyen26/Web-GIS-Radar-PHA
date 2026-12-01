import React from "react";
import NumberField from "./NumberField";
import TextField from "./TextField";
import SelectField from "./SelectField";
import MultiSelectField from "./MultiSelectField";
import TimeField from "./TimeField";
import ReadOnlyField from "./ReadOnlyField";
import DirectionField from "./DirectionField";

// Control for each field "type" in fields.json
const CONTROLS = {
  number: NumberField,
  text: TextField,
  select: SelectField,
  multiselect: MultiSelectField,
  time: TimeField,
  datetime: TimeField,
  direction: DirectionField,
};

// Types whose control is built in a later step of the roadmap
const LATER_STEPS = {
  communes: "Chọn xã/phường trên bản đồ: làm ở bước 2.9",
  image: "Dán, tải lên hoặc chụp bản đồ: làm ở giai đoạn 3",
};

// One form field, picked by the field's type.
// autoText: what a system-filled field shows (e.g. "Cấp khi ban hành").
// emptyHint: for a multi select with nothing to choose from yet.
const BulletinField = ({
  field,
  value,
  error,
  onChange,
  autoText,
  emptyHint,
}) => {
  // Filled by the system: the author only sees what it will be
  if (field.autoFill && !field.editable) {
    return <ReadOnlyField label={field.label} text={autoText ?? "Tự điền"} />;
  }
  if (LATER_STEPS[field.type]) {
    return <ReadOnlyField label={field.label} text={LATER_STEPS[field.type]} />;
  }

  const Control = CONTROLS[field.type];
  if (!Control) {
    return (
      <ReadOnlyField
        label={field.label}
        text={`Chưa hỗ trợ loại ô "${field.type}"`}
      />
    );
  }
  return (
    <Control
      field={field}
      value={value}
      error={error}
      onChange={onChange}
      emptyHint={emptyHint}
    />
  );
};

export default BulletinField;
