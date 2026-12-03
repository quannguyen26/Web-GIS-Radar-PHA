import React, { useCallback, useState } from "react";
import { ConfirmContext } from "../../context/ConfirmContext";
import ConfirmDialog from "./ConfirmDialog";

// Gives every page confirm(options) -> Promise<boolean> (see useConfirm),
// and shows one ConfirmDialog at a time.
// options: { title, message, confirmText, cancelText, tone: "danger" }
const ConfirmProvider = ({ children }) => {
  // The open question and the function that answers it
  const [request, setRequest] = useState(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        setRequest((previous) => {
          previous?.resolve(false); // a newer question replaces an open one
          return { options, resolve };
        });
      }),
    [],
  );

  const answer = (value) => {
    request.resolve(value);
    setRequest(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && (
        <ConfirmDialog
          {...request.options}
          onConfirm={() => answer(true)}
          onCancel={() => answer(false)}
        />
      )}
    </ConfirmContext.Provider>
  );
};

export default ConfirmProvider;
