// Copy of a bulletin being composed, kept in the browser until the server
// has saved it (spec "Tự lưu"): lost network, closed tab... Only draft
// content goes here, never tokens. One key per user and draft ("new" for a
// bulletin whose draft is not created on the server yet).
// Storage can be full or blocked (private window): then every call quietly
// does nothing and the server copy still works.

const keyOf = (userId, draftKey) => `bulletinDraft:${userId}:${draftKey}`;

// { templateId, values, savedAt } or null
export const readLocalDraft = (userId, draftKey) => {
  try {
    const raw = localStorage.getItem(keyOf(userId, draftKey));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writeLocalDraft = (userId, draftKey, { templateId, values }) => {
  try {
    localStorage.setItem(
      keyOf(userId, draftKey),
      JSON.stringify({ templateId, values, savedAt: new Date().toISOString() }),
    );
  } catch {
    // Not stored: the server copy is still saved
  }
};

export const removeLocalDraft = (userId, draftKey) => {
  try {
    localStorage.removeItem(keyOf(userId, draftKey));
  } catch {
    // Nothing to do
  }
};
