import { X } from "lucide-react";
import { createPortal } from "react-dom";
import useEscapeKey from "../../lib/useEscapeKey";
import SignatureCard from "../account/SignatureCard";

// Modal for an admin to view / replace another user's signature (step 3.3).
// Same card as on the account page; the backend checks the permission.
// Escape closes it, like the × button.
const SignatureDialog = ({ user, onClose, onUploaded }) => {
  useEscapeKey(onClose);

  // Portal into <body>, like the other admin dialogs (see ResetPasswordDialog)
  return createPortal(
    <div
      className="fixed inset-0 z-1200 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-dialog-title"
    >
      <div className="relative w-full max-w-md rounded-2xl border border-gray-200 bg-slate-50 p-5 shadow-xl dark:border-slate-800 dark:bg-[#0f172a]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="absolute top-3 right-3 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
        >
          <X size={18} />
        </button>
        <h2
          id="signature-dialog-title"
          className="pr-8 text-lg font-bold text-slate-800 dark:text-slate-100"
        >
          Chữ ký của {user.fullName || user.username}
        </h2>
        <p className="mt-1 mb-4 text-sm text-slate-500 dark:text-slate-400">
          Tài khoản <strong>{user.username}</strong>
        </p>
        <SignatureCard
          userId={user.id}
          hasSignature={user.hasSignature}
          onUploaded={onUploaded}
        />
      </div>
    </div>,
    document.body,
  );
};

export default SignatureDialog;
