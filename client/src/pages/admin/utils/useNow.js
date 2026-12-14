import { useEffect, useState } from 'react'

// The current time, refreshed every `everyMs` (default 30 s) while the tab is visible, so clocks
// and "now" markers stay live without wasting CPU on background tabs.
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let id = null
    const start = () => {
      if (id !== null) return
      id = setInterval(() => setNow(new Date()), everyMs)
    }
    const stop = () => {
      if (id === null) return
      clearInterval(id)
      id = null
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        stop()
      } else {
        setNow(new Date())
        start()
      }
    }
    if (document.visibilityState !== 'hidden') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [everyMs])
  return now
}
