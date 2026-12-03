import { toast } from "sonner";

// Toast notices (shown by AppToaster, bottom-right). Errors stay longer so
// there is time to read them; both have a close button.
export const notify = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message, { duration: 8000 }),
};
