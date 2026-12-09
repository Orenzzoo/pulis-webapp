import { useMemo, useState } from 'react'
import { ScheduleContext } from './context.js'
import { PERSONNEL, seedSchedules } from './mockSchedule.js'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'

// Duty schedules, shared by every role: Operations makes them, Admin and the Chief read them,
// and Admin's attendance follows them. Mock data in memory until the API exists, so a schedule
// saved by Operations shows up for Admin in the same tab only.
export default function ScheduleProvider({ children }) {
  const [schedules, setSchedules] = useState(seedSchedules)
  const { account } = useSession()
  const by = account ? displayName(account) : ''

  const value = useMemo(() => {
    const sorted = [...schedules].sort((a, b) => a.start.localeCompare(b.start))
    return {
      schedules: sorted,
      personnel: PERSONNEL,
      saveSchedule(schedule) {
        const saved = { ...schedule, id: schedule.id ?? `SCH-${Date.now()}`, updatedBy: by, updatedAt: new Date().toISOString() }
        setSchedules((list) => [...list.filter((s) => s.id !== saved.id), saved])
        return saved
      },
      removeSchedule(id) {
        setSchedules((list) => list.filter((s) => s.id !== id))
      },
    }
  }, [schedules, by])

  return <ScheduleContext.Provider value={value}>{children}</ScheduleContext.Provider>
}
