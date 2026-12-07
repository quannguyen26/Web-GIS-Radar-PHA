import React from "react";

// One placeholder of the document. Filled parts get a light background so
// the author sees what comes from the form; a missing one shows "…".
// optional: print nothing when empty (e.g. the intro {8}).
export const Slot = ({ texts, n, optional = false }) => {
  const text = texts[n];
  if (!text && optional) return null;
  return (
    <mark
      className={`rounded-sm px-[0.5pt] text-inherit ${
        text ? "bg-indigo-100" : "bg-amber-100"
      }`}
      title={`{${n}}`}
    >
      {text || "…"}
    </mark>
  );
};

// Short centered rule under a heading line (picture lines in the docx,
// placed offset down from the top of their paragraph)
export const Rule = ({ width, offset = "1pt" }) => (
  <span
    aria-hidden="true"
    className="mx-auto block border-t border-black"
    style={{ width, marginTop: offset }}
  />
);
