import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { clearLockError, lockErrorFor, lockFor, runLocked, subscribeLocks } from './actionLocks.js'
import { formFor, succeeded } from './pendingAction.js'

// The running action and last failure for one record (`key`, see utils/actionLocks.js).
// `run(name, action)` resolves to { ok, error, skipped }. `onSuccess(name)` runs once the record
// has really changed (`version`, its history length), never for a failure the store reported in
// its notice and resolved; that's where a panel moves focus after its button disappears.
export function usePendingAction(key, { version, onSuccess } = {}) {
  const read = () => lockFor(key)
  const readError = () => lockErrorFor(key)
  const busy = useSyncExternalStore(subscribeLocks, read, read)
  const error = useSyncExternalStore(subscribeLocks, readError, readError)
  const [done, setDone] = useState(null)
  const handled = useRef(null)
  const success = useRef(onSuccess)
  useLayoutEffect(() => {
    success.current = onSuccess
  })

  // Runs in the commit that has both the finished action and the store's update.
  useEffect(() => {
    if (!done || handled.current === done) return
    handled.current = done
    if (succeeded(done, version)) success.current?.(done.name)
  }, [done, version])

  const run = useCallback(async (name, action) => {
    const result = await runLocked(key, name, action)
    if (!result.skipped) setDone({ name, ok: result.ok, start: version })
    return result
  }, [key, version])
  const clearError = useCallback(() => clearLockError(key), [key])
  return { busy, error, run, clearError }
}

// The open form on a record, or null; see formFor.
export function useRecordForm(version) {
  const [state, setState] = useState(null)
  const open = useCallback((mode) => setState({ mode, version }), [version])
  const close = useCallback(() => setState(null), [])
  return [formFor(state, version), open, close]
}
