import { createContext, useContext } from "react";

// confirm(options) -> Promise<boolean>, given by ConfirmProvider.
// Replaces window.confirm with the app's own dialog:
//   if (!(await confirm({ title: "Xóa bản nháp?", tone: "danger" }))) return;
export const ConfirmContext = createContext(null);

export const useConfirm = () => useContext(ConfirmContext);
