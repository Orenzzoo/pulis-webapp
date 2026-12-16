import { useEffect, useRef } from 'react'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

function focusableIn(root) {
  return [...root.querySelectorAll(FOCUSABLE)].filter((el) => {
    if (el.hasAttribute('hidden') || el.closest('[hidden], [inert]')) return false
    if (el.getClientRects().length === 0) return false
    return getComputedStyle(el).visibility !== 'hidden'
  })
}

// Traps Tab focus inside an open modal dialog and restores focus to the trigger on close.
// Attach the returned ref to the `role="dialog"` element.
export function useModalFocus(active = true) {
  const ref = useRef(null)

  useEffect(() => {
    if (!active) return undefined
    const el = ref.current
    if (!el) return undefined

    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null

    // Leave focus alone if an input inside the dialog already received autoFocus.
    if (!el.contains(document.activeElement)) {
      const [first] = focusableIn(el)
      if (first) {
        first.focus({ preventScroll: true })
      } else {
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
        el.focus({ preventScroll: true })
      }
    }

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]')
      if (dialogs.length > 1 && dialogs[dialogs.length - 1] !== el) return

      const items = focusableIn(el)
      if (items.length === 0) {
        e.preventDefault()
        el.focus({ preventScroll: true })
        return
      }

      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement

      if (!el.contains(current)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (e.shiftKey && (current === first || current === el)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && current === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (prev?.isConnected && typeof prev.focus === 'function') {
        prev.focus({ preventScroll: true })
      }
    }
  }, [active])

  return ref
}
