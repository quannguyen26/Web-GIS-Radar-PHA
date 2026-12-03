import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, HelpCircle } from "lucide-react";

// Look of each tone: "danger" for actions that delete or lock
const TONES = {
  danger: {
    Icon: AlertTriangle,
    iconBox: "bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400",
    button:
      "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500/40 dark:bg-rose-500 dark:hover:bg-rose-600",
  },
  default: {
    Icon: HelpCircle,
    iconBox:
      "bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400",
    button:
      "bg-indigo-600 hover:bg-indigo-700 focus-visible:ring-indigo-500/40 dark:bg-indigo-500 dark:hover:bg-indigo-600",
  },
};

// Confirmation dialog in the app's style (instead of window.confirm).
// Keyboard: focus starts on "Hủy" (the safe answer), Tab stays inside,
// Escape cancels, Enter presses the focused button. A click on the dim
// background also cancels. Focus goes back where it was on close.
const ConfirmDialog = ({
  title,
  message,
  confirmText = "Đồng ý",
  cancelText = "Hủy",
  tone = "default",
  onConfirm,
  onCancel,
}) => {
  const { Icon, iconBox, button } = TONES[tone] || TONES.default;
  const cardRef = useRef(null);
  const cancelRef = useRef(null);

  // Focus "Hủy" on open; give focus back to the opener on close
  useEffect(() => {
    const opener = document.activeElement;
    cancelRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
      return;
    }
    // Keep Tab inside the dialog (it has only its two buttons)
    if (e.key === "Tab") {
      const buttons = [...cardRef.current.querySelectorAll("button")];
      const index = buttons.indexOf(document.activeElement);
      const next = e.shiftKey
        ? (index - 1 + buttons.length) % buttons.length
        : (index + 1) % buttons.length;
      e.preventDefault();
      buttons[next].focus();
    }
  };

  // Rendered into <body> (portal): pages sit inside the map area, whose
  // stacking context would otherwise keep it under the header and sidebar
  return createPortal(
    <div
      className="fixed inset-0 z-1300 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={cardRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={message ? "confirm-dialog-message" : undefined}
        onKeyDown={handleKeyDown}
        className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#1e293b]"
      >
        <div className="flex items-start gap-4">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconBox}`}
            aria-hidden="true"
          >
            <Icon size={20} />
          </span>
          <div className="flex flex-col gap-1.5 pt-1">
            <h2
              id="confirm-dialog-title"
              className="text-base font-bold text-slate-800 dark:text-slate-100"
            >
              {title}
            </h2>
            {message && (
              <p
                id="confirm-dialog-message"
                className="text-sm text-slate-600 dark:text-slate-400"
              >
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-[13px] font-semibold text-slate-800 outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-11 rounded-xl px-4 text-[13px] font-bold text-white outline-none focus-visible:ring-2 ${button}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ConfirmDialog;
