import React from "react";
import { Toaster } from "sonner";
import { useTheme } from "../../context/ThemeContext";

// Short notices in the bottom-right corner (sonner), for the result of an
// action the user just did: "Đã xóa bản nháp", "Không lưu được"...
// Messages tied to a form field, a page that failed to load, or a lasting
// state stay on the page (see the analysis of 03/12/2026).
// Call it anywhere with: toast.success("…") / toast.error("…")
const AppToaster = () => {
  const { isDarkMode } = useTheme();
  return (
    <Toaster
      position="bottom-right"
      theme={isDarkMode ? "dark" : "light"}
      richColors
      closeButton
      duration={4000}
      toastOptions={{
        style: { fontFamily: "var(--font-jakarta)" },
      }}
    />
  );
};

export default AppToaster;
