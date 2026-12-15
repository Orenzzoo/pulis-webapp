import { errorText } from './pendingAction.js'

// Which action is running on which record ('request:REQ-1', 'document:DOC-1', 'form:<template>'),
// for the whole session, outside any component, so a lock outlives the panel or dialog that
// started it. The last failure per record is kept too, until the next try or a Cancel.
const running = new Map()
const failures = new Map()
const listeners = new Set()

function emit() {
  for (const listener of listeners) listener()
}

export function subscribeLocks(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const lockFor = (key) => running.get(key) ?? null
export const lockErrorFor = (key) => failures.get(key) ?? ''

export function clearLockError(key) {
  if (failures.delete(key)) emit()
}

// Runs `action` unless something already runs on `key`. Resolves to { ok }, { ok: false, error }
// or { ok: false, skipped: true }; never throws.
export async function runLocked(key, name, action) {
  if (running.has(key)) return { ok: false, skipped: true }
  running.set(key, name)
  failures.delete(key)
  emit()
  try {
    await action()
    return { ok: true }
  } catch (err) {
    const error = errorText(err)
    failures.set(key, error)
    return { ok: false, error }
  } finally {
    running.delete(key)
    emit()
  }
}
