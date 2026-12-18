import { lockFor } from '../../../utils/actionLocks.js'
import { isDraftDirty } from './reports.js'

// The daily report being written, one per account. It lives outside the page, so visiting another
// page and coming back keeps what was typed, and a submit that finishes after the page has gone
// still resets it and leaves the confirmation for the next visit. Each account has its own entry:
// a submit that finishes after someone else has signed in on this tab touches only the account
// that started it. Like the Operations departure draft (operations/utils/departureDraft.js) it
// lasts for the tab, so the browser is asked to warn before a reload or close loses a typed draft
// or a submit still running.
//
// Per account: { form, start, rows, nextKey, sent, announced }
// - form: the form state (reports.js blankReport shape, activities carry `personnelInput`)
// - start: what the form started with, so prefilled values don't count as typed (isDraftDirty)
// - rows: one { key, collapsed } per activity; stable keys keep focus and typed names in place
// - sent: the report just submitted, shown with Copy until dismissed or the next edit
// - announced: the page has shown and focused that confirmation once (a submit can finish while
//   the user is on another page; the Daily report reveals it when they come back)
let state = {}
const listeners = new Set()

export const submitLockKey = (owner) => `pcr-report:${owner}`

export function subscribeDraft(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const readDraft = () => state

export const draftFor = (snapshot, owner) => snapshot[owner] ?? null

function emit() {
  for (const listener of listeners) listener()
}

// A fresh draft from a blank report (reports.js blankReport).
export function freshDraft(report, sent = null, from = 0, announced = false) {
  return { form: report, start: report, rows: [{ key: from, collapsed: false }], nextKey: from + 1, sent, announced }
}

export function saveDraft(owner, draft) {
  state = { ...state, [owner]: draft }
  emit()
}

// A submitted report: the draft starts again from `blank`, and the confirmation shows `report`.
export function markSubmitted(owner, report, blank) {
  const nextKey = state[owner]?.nextKey ?? 1
  saveDraft(owner, freshDraft(blank, report, nextKey))
}

// The confirmation has been shown and focused; coming back to the page later doesn't move focus again.
export function markAnnounced(owner) {
  if (state[owner]?.sent && !state[owner].announced) saveDraft(owner, { ...state[owner], announced: true })
}

export function isDirty(draft) {
  return Boolean(draft?.form && isDraftDirty(draft.form, draft.start))
}

// Anything a reload or closing the tab would lose: a typed draft or a submit still running, for any
// account that used this tab.
export function hasUnsavedWork(snapshot = state, running = lockFor) {
  return Object.entries(snapshot).some(([owner, draft]) => isDirty(draft) || Boolean(running(submitLockKey(owner))))
}

function warnBeforeUnload(event) {
  if (!hasUnsavedWork()) return
  event.preventDefault()
  event.returnValue = ''
}

// One listener for the tab, so the warning holds on every page, not only on the Daily report.
if (typeof window !== 'undefined') window.addEventListener('beforeunload', warnBeforeUnload)
