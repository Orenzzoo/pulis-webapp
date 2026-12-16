import { useEffect, useState } from 'react'

// The current time, refreshed every `ms`, so "Out 35 min" keeps counting and Today / This week
// roll over at midnight without a reload.
export function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), ms)
    return () => clearInterval(timer)
  }, [ms])
  return now
}
