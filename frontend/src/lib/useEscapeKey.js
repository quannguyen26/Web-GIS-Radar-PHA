import { useEffect } from "react";

// Calls onEscape when the Escape key is pressed, while `enabled` is true.
// Used by modal dialogs so Escape closes them.
const useEscapeKey = (onEscape, enabled = true) => {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onEscape();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onEscape, enabled]);
};

export default useEscapeKey;
