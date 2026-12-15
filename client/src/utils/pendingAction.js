// Pending state for the actions on a record (start, release, decline, advance, approve, sign off,
// return, resend, mark printed, acknowledge) and for saving a filled form as a PDF.
//
// One action runs at a time per record: while it runs, every action button for that record is
// disabled and says so, and a second click is ignored, so a slow upload or a double click can't
// release, approve or decline twice. The lock belongs to the record, not to the panel showing it
// (utils/actionLocks.js), so closing and reopening the inspector or a dialog mid-action finds it
// still locked. A store action that throws leaves its message for the panel; the live provider
// reports most failures in its own notice and resolves instead. So "it resolved" isn't "it
// worked": a record action worked only if the record changed (its history grew).

export const RETRY_TEXT = "That didn't go through. Try again."

export function errorText(err) {
  return err instanceof Error && err.message ? err.message : RETRY_TEXT
}

// `done` is { ok, start } for a finished action: whether it resolved, and the record's version
// when it started. Without a version to compare (a form save), resolving is success.
export function succeeded(done, version) {
  if (!done?.ok) return false
  return version === undefined || version !== done.start
}

// A form opened on a record (release, decline, return, sign off) belongs to the record as it was
// when it opened; `version` is the record's history length. A successful action adds a history
// entry, which closes the form; a failure changes nothing, so the form stays open as typed. A form
// never reopens by itself when the record comes back later (a returned document resent).
export function formFor(state, version) {
  return state && state.version === version ? state.mode : null
}
