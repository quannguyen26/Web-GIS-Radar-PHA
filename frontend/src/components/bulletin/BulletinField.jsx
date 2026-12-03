import React from "react";
import NumberField from "./NumberField";
import TextField from "./TextField";
import SelectField from "./SelectField";
import MultiSelectField from "./MultiSelectField";
import TimeField from "./TimeField";
import ReadOnlyField from "./ReadOnlyField";
import DirectionField from "./DirectionField";
import CommunesField from "./CommunesField";

// Control for each field "type" in fields.json
const CONTROLS = {
  number: NumberField,
  text: TextField,
  select: SelectField,
  multiselect: MultiSelectField,
  time: TimeField,
  datetime: TimeField,
  direction: DirectionField,
  communes: CommunesField,
};

// Types whose control is built in a later step of the roadmap
const LATER_STEPS = {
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

  // Templates before v3 have no province list for this field (spec 2.11)
  if (field.type === "communes" && !field.provinces) {
    return (
      <ReadOnlyField
        label={field.label}
        text="Nháp tạo bằng mẫu cũ, không chọn được xã/phường. Hãy tạo bản tin mới."
      />
    );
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
