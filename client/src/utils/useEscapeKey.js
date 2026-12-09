import { useEffect, useRef } from 'react'

// Calls `onEscape` when Escape is pressed while `enabled` is true. Keeps the latest callback in
// a ref so inline handlers from parents do not detach and re-attach the listener on every render.
export function useEscapeKey(onEscape, enabled = true) {
  const ref = useRef(onEscape)
  useEffect(() => {
    ref.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!enabled) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') ref.current?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [enabled])
}
