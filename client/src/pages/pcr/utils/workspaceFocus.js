import { useEffect, useRef } from 'react'

const visible = (element) => Boolean(element?.isConnected && element.getClientRects().length)

// Puts focus back after the report dialog is dismissed by any route (Close, Escape, backdrop,
// browser Back). It watches the `id` parameter, so it runs after React removed the dialog and the
// native modal no longer blocks focus. `rowId(id)` is the DOM id of the button that opened it;
// without a visible one (a direct link) focus goes to the page heading.
export function useDialogFocusReturn(id, rowId, heading) {
  const last = useRef(null)

  useEffect(() => {
    if (id) {
      last.current = id
      return
    }
    if (!last.current) return
    const row = document.getElementById(rowId(last.current))
    last.current = null
    const target = visible(row) ? row : heading.current
    target?.focus()
  }, [id, rowId, heading])
}

// Add or remove `id` without touching the other parameters (layout and filters survive).
export function withId(params, id) {
  const next = new URLSearchParams(params)
  if (id) next.set('id', id)
  else next.delete('id')
  return next
}

// DOM id of a control inside one activity of the form (the key stays put when activities are removed).
export const activityControlId = (formId, key, field) => `${formId}-a${key}-${field}`
