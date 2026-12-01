import React from "react";
import FieldShell from "./FieldShell";
import { readOnlyBoxClass } from "./fieldStyles";

// A box the author cannot type in: values the system fills in, and fields
// whose control comes in a later step.
const ReadOnlyField = ({ label, text }) => {
  return (
    <FieldShell label={label}>
      <div className={readOnlyBoxClass}>{text}</div>
    </FieldShell>
  );
};

export default ReadOnlyField;
