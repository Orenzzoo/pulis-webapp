import { useContext, useEffect, useRef, useState } from 'react'
import { LayoutSwitchGuardContext } from '../../../components/layoutSwitchGuard.js'
import { isDraftDirty } from './reports.js'

const visible = (element) => Boolean(element?.isConnected && element.getClientRects().length)

// Asks before "Try workspace view" / "Original view" throws away a draft that has been touched.
// `pending` is the switch waiting for an answer ({ to, trigger }); the page shows
// DiscardDraftDialog while it is set and calls `keep` or `discard`.
export function useDraftGuard({ form, start, heading }) {
  const guardRef = useContext(LayoutSwitchGuardContext)
  const [pending, setPending] = useState(null)
  const formRef = useRef(form)
  const startRef = useRef(start)
  const triggerRef = useRef(null)
  const asked = useRef(false)

  useEffect(() => {
    formRef.current = form
    startRef.current = start
  })

  useEffect(() => {
    if (!guardRef) return undefined
    const check = (to, trigger) => {
      if (!isDraftDirty(formRef.current, startRef.current)) return false
      triggerRef.current = trigger
      setPending({ to })
      return true
    }
    guardRef.current = check
    return () => {
      if (guardRef.current === check) guardRef.current = null
    }
  }, [guardRef])

  // Focus goes back only after React has removed the dialog, so the native modal can't block it.
  // Discarding leaves `pending` set and navigates away, so this never runs for it.
  useEffect(() => {
    if (pending) {
      asked.current = true
      return
    }
    if (!asked.current) return
    asked.current = false
    const trigger = triggerRef.current
    triggerRef.current = null
    const target = visible(trigger) ? trigger : heading.current
    target?.focus()
  }, [pending, heading])

  return { pending, keep: () => setPending(null) }
}
