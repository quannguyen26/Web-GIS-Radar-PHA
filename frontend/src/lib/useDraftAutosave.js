import { useCallback, useEffect, useRef, useState } from "react";
import api from "./api";
import { removeLocalDraft, writeLocalDraft } from "./draftStorage";

// Wait this long after the last change before saving (spec "Tự lưu")
const SAVE_DELAY_MS = 1500;
// After a failed save, try again after this long (or when back online)
const RETRY_DELAY_MS = 20000;

// Auto-save of a bulletin draft (step 2.11).
// Call schedule(values, hasContent) from the change handler: the values are
// kept in the browser at once and sent to the server 1.5s after the last
// change. The first save creates the draft (POST), only once hasContent is
// true; later saves replace it (PATCH). Saves run one at a time.
// draftId: id of the open draft, or null for a new bulletin.
// onCreated(id): called after the draft is created on the server.
// status: "idle" | "pending" | "saving" | "saved" | "error"
export const useDraftAutosave = ({
  userId,
  draftId,
  templateId,
  onCreated,
}) => {
  const [status, setStatus] = useState("idle");
  const [savedAt, setSavedAt] = useState(null);
  // Mutable state shared by timers and requests (no re-render needed)
  const ref = useRef({
    draftId,
    values: null,
    hasContent: false,
    version: 0, // bumped on every change
    savedVersion: 0, // last version the server has
    isSaving: false,
    timer: null,
  });

  // Follow what the page gives (opening a draft, template loaded)
  useEffect(() => {
    if (draftId) ref.current.draftId = draftId;
    ref.current.templateId = templateId;
    ref.current.onCreated = onCreated;
  }, [draftId, templateId, onCreated]);

  // Send the latest values. Resolves to true when the server has them
  // (saved now, or nothing new to save), false otherwise.
  const save = useCallback(async () => {
    const s = ref.current;
    clearTimeout(s.timer);
    s.timer = null;
    if (s.isSaving) return false; // its own save follows when it ends
    if (s.version === s.savedVersion) return true;
    // A new bulletin is created on the server only once it has content
    if (!s.draftId && !s.hasContent) return false;

    let isSaved = false;

    const version = s.version;
    s.isSaving = true;
    setStatus("saving");
    try {
      if (s.draftId) {
        await api.patch(`/bulletins/${s.draftId}`, { fieldValues: s.values });
      } else {
        const res = await api.post("/bulletins", { fieldValues: s.values });
        s.draftId = res.data.id;
        removeLocalDraft(userId, "new");
        s.onCreated?.(res.data.id);
      }
      s.savedVersion = version;
      isSaved = true;
      setSavedAt(new Date());
      if (s.version === version) {
        // Nothing changed meanwhile: the browser copy is no longer needed
        removeLocalDraft(userId, s.draftId);
        setStatus("saved");
      } else {
        // Changed while saving: keep the copy, under the draft's id now
        writeLocalDraft(userId, s.draftId, {
          templateId: s.templateId,
          values: s.values,
        });
        setStatus("pending");
      }
    } catch (error) {
      console.error("Lỗi khi tự lưu bản nháp", error);
      setStatus("error");
      s.timer = setTimeout(() => save(), RETRY_DELAY_MS);
    } finally {
      s.isSaving = false;
    }
    // Changes made while this save ran get their own save
    if (s.version !== s.savedVersion && !s.timer) {
      s.timer = setTimeout(() => save(), SAVE_DELAY_MS);
    }
    return isSaved;
  }, [userId]);

  // Record a change: keep it in the browser, save it after a short pause
  const schedule = useCallback(
    (values, hasContent) => {
      const s = ref.current;
      s.values = values;
      s.hasContent = hasContent;
      s.version += 1;
      if (s.draftId || hasContent) {
        writeLocalDraft(userId, s.draftId ?? "new", {
          templateId: s.templateId,
          values,
        });
      }
      setStatus(s.draftId || hasContent ? "pending" : "idle");
      clearTimeout(s.timer);
      s.timer = setTimeout(() => {
        s.timer = null;
        save();
      }, SAVE_DELAY_MS);
    },
    [userId, save],
  );

  // Save at once ("Lưu nháp" button); resolves to true when saved
  const saveNow = useCallback(() => save(), [save]);

  // Work on an opened draft from now on (before its first change is
  // scheduled, so the browser copy goes under its id, not "new")
  const attach = useCallback((id) => {
    ref.current.draftId = id;
  }, []);

  // Stop saving (the draft was deleted): nothing pending any more
  const cancel = useCallback(() => {
    const s = ref.current;
    clearTimeout(s.timer);
    s.timer = null;
    s.savedVersion = s.version;
  }, []);

  // Back online: save what is waiting
  useEffect(() => {
    const handleOnline = () => save();
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [save]);

  // Leaving the page: stop the timers and send what is waiting (the browser
  // copy stays until a later save succeeds)
  useEffect(() => {
    const s = ref.current;
    return () => {
      clearTimeout(s.timer);
      if (s.draftId && s.version !== s.savedVersion && !s.isSaving) {
        api
          .patch(`/bulletins/${s.draftId}`, { fieldValues: s.values })
          .then(() => removeLocalDraft(userId, s.draftId))
          .catch(() => {}); // kept in the browser for next time
      }
    };
  }, [userId]);

  return { status, savedAt, schedule, saveNow, attach, cancel };
};
