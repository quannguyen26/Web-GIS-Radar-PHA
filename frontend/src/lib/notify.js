import { toast } from "sonner";

// Toast notices (shown by AppToaster, bottom-right). Errors stay longer so
// there is time to read them; both have a close button.
// action (optional): { label, onClick } shows a button in the error toast.
export const notify = {
  success: (message) => toast.success(message),
  error: (message, { action } = {}) =>
    toast.error(message, { duration: action ? 15000 : 8000, action }),
};
