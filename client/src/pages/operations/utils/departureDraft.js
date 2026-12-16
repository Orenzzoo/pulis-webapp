import { lockFor } from '../../../utils/actionLocks.js'

// The departure being typed in the Concept B composer, one per account. It lives outside the
// page, so closing the composer, opening a team or visiting another page and coming back keeps
// what was typed, and a save that finishes after the page has gone still clears it. Each account
// has its own entry: a save that finishes after someone else has signed in on this tab updates
// only the account that started it.
// Like the action locks (utils/actionLocks.js) it lasts for the tab, not across a reload, so the
// browser is asked to warn before a reload or close throws away a typed draft or a running save,
// whatever page is open by then.
const EMPTY = { form: null, patrollerInput: '', logged: null }
let state = {} // account -> { form, patrollerInput, logged }
const listeners = new Set()

export const saveLockKey = (owner) => `departure:${owner}`

function set(owner, patch) {
  state = { ...state, [owner]: { ...EMPTY, ...state[owner], ...patch } }
  for (const listener of listeners) listener()
}

export function subscribeDraft(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const readDraft = () => state

// The draft as the given account sees it.
export function draftFor(snapshot, owner) {
  return snapshot[owner] ?? EMPTY
}

export function saveDraft(owner, form, patrollerInput = '') {
  set(owner, { form, patrollerInput })
}

// A saved departure: the draft is done, and the page shows the new team when it next renders.
export function markLogged(owner, item) {
  set(owner, { form: null, patrollerInput: '', logged: item })
}

export function takeLogged(owner) {
  const item = state[owner]?.logged
  if (!item) return null
  set(owner, { logged: null })
  return item
}

const TYPED = ['sector', 'subSector', 'activity', 'otherActivity', 'location', 'teamLeader', 'dutyGroup', 'mobile', 'information']

// Whether there is anything worth asking about. The date, time and supervisor are filled in for
// the user, so they don't count; a patroller name typed but not added yet does.
export function isDraftDirty(form, patrollerInput = '') {
  if (!form) return false
  return TYPED.some((key) => String(form[key] ?? '').trim() !== '') ||
    form.patrollers.length > 0 ||
    patrollerInput.trim() !== ''
}

// Anything a reload or closing the tab would lose: a typed draft or a save still running, for any
// account that used this tab.
export function hasUnsavedWork(snapshot = state, running = lockFor) {
  return Object.entries(snapshot).some(([owner, draft]) =>
    isDraftDirty(draft.form, draft.patrollerInput) || Boolean(running(saveLockKey(owner))))
}

function warnBeforeUnload(event) {
  if (!hasUnsavedWork()) return
  event.preventDefault()
  event.returnValue = ''
}

// One listener for the tab, so the warning holds on every page, not only while Interventions is open.
if (typeof window !== 'undefined') window.addEventListener('beforeunload', warnBeforeUnload)
