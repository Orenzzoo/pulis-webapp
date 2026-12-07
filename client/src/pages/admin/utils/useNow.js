import { useEffect, useState } from 'react'

// The current time, refreshed every `everyMs` (default 30 s), so clocks and "now" markers on a
// page left open all shift keep moving instead of freezing at the time it loaded.
export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), everyMs)
    return () => clearInterval(id)
  }, [everyMs])
  return now
}
