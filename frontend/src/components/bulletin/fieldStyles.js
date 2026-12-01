// Shared Tailwind classes for bulletin form controls.
const baseInput =
  "w-full rounded-[10px] border bg-gray-50 px-3 text-sm text-gray-900 outline-none transition-all focus:bg-white focus:ring-2 disabled:opacity-60 dark:bg-slate-900/60 dark:text-slate-100 dark:focus:bg-slate-900";

const normalBorder =
  "border-gray-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-500";

const errorBorder =
  "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-400";

// Class for a one-line input (number, text, time); red border on error.
export const inputClass = (hasError) =>
  `h-11 ${baseInput} ${hasError ? errorBorder : normalBorder}`;

// Class for a multi-line text box; the user can drag it taller.
export const textareaClass = (hasError) =>
  `min-h-24 resize-y py-2 ${baseInput} ${hasError ? errorBorder : normalBorder}`;

// Class for an option button (single or multi select); highlighted when chosen.
export const chipClass = (selected) =>
  `min-h-11 rounded-[10px] border px-3 py-2 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
    selected
      ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
      : "border-gray-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:bg-slate-800"
  }`;

// Class for a chosen item of a multi select, shown as a removable tag.
export const tagClass =
  "inline-flex min-h-9 items-center gap-1 rounded-full bg-indigo-100 py-1 pr-1 pl-3 text-sm font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300";

// Class for a read-only box (filled automatically, the user cannot type).
export const readOnlyBoxClass =
  "flex min-h-11 w-full items-center rounded-[10px] border border-dashed border-slate-300 bg-transparent px-3 text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400";
