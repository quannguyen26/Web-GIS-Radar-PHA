import React, { useEffect, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import FieldShell from "./FieldShell";
import { tagClass } from "./fieldStyles";

// Multi choice as in the design: chosen items are tags with a remove button,
// and a "Thêm" button opens the list of items not chosen yet.
// Chosen items are kept in the options' order, whatever the click order.
// emptyHint: text shown when there is nothing to choose from yet.
const MultiSelectField = ({ field, value, error, onChange, emptyHint }) => {
  const options = field.options || [];
  const chosen = Array.isArray(value) ? value : [];
  const remaining = options.filter((o) => !chosen.includes(o.value));
  const itemsLeft =
    field.maxItems === undefined ? null : field.maxItems - chosen.length;
  const canAdd = remaining.length > 0 && (itemsLeft === null || itemsLeft > 0);

  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef(null);

  // Close the list on a click outside it, or on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setIsOpen(false);
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const labelOf = (item) =>
    options.find((o) => o.value === item)?.label ?? item;

  const add = (item) => {
    const next = options
      .map((o) => o.value)
      .filter((v) => v === item || chosen.includes(v));
    onChange(next);
    // Close when nothing more can be added
    const isFull = field.maxItems !== undefined && next.length >= field.maxItems;
    if (isFull || remaining.length === 1) setIsOpen(false);
  };

  const remove = (item) => onChange(chosen.filter((v) => v !== item));

  return (
    <FieldShell label={field.label} error={error}>
      <div ref={boxRef} className="relative">
        <div
          className={`flex min-h-11 flex-wrap items-center gap-2 rounded-[10px] border p-1.5 ${
            error
              ? "border-rose-500 dark:border-rose-400"
              : "border-gray-200 dark:border-slate-700"
          }`}
        >
          {chosen.map((item) => (
            <span key={item} className={tagClass}>
              {labelOf(item)}
              <button
                type="button"
                onClick={() => remove(item)}
                aria-label={`Bỏ ${labelOf(item)}`}
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-indigo-200 dark:hover:bg-indigo-500/30"
              >
                <X size={14} />
              </button>
            </span>
          ))}
          {canAdd && (
            <button
              type="button"
              onClick={() => setIsOpen((open) => !open)}
              aria-expanded={isOpen}
              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-dashed border-slate-400 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-500 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Plus size={14} />
              {itemsLeft === null ? "Thêm" : `Thêm (còn ${itemsLeft})`}
            </button>
          )}
          {options.length === 0 && emptyHint && (
            <span className="px-1.5 text-sm text-slate-500 dark:text-slate-400">
              {emptyHint}
            </span>
          )}
        </div>

        {isOpen && canAdd && (
          <ul className="absolute left-0 z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-[10px] border border-gray-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {remaining.map((o) => (
              <li key={o.value}>
                <button
                  type="button"
                  onClick={() => add(o.value)}
                  className="w-full rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {o.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FieldShell>
  );
};

export default MultiSelectField;
