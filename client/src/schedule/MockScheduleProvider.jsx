import { useMemo, useState } from 'react'
import { ScheduleContext } from './context.js'
import { PERSONNEL, seedSchedules } from './mockSchedule.js'
import { SHIFTS } from '../pages/admin/data/mockAdmin.js'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'

// Offline fallback when client/.env is absent: in-memory duty schedules built from mock personnel.
export default function MockScheduleProvider({ children }) {
  const [schedules, setSchedules] = useState(seedSchedules)
  const { account } = useSession()
  const by = account ? displayName(account) : ''

  const value = useMemo(() => {
    const sorted = [...schedules].sort((a, b) => a.start.localeCompare(b.start))
    return {
      schedules: sorted,
      personnel: PERSONNEL,
      defaultShifts: SHIFTS,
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
