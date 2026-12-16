import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { ScheduleContext } from './context.js'
import { deleteDutySchedule, loadScheduleData, saveDutySchedule, watchSchedules } from './liveScheduleApi.js'
import { useSession } from '../session/useSession.js'
import '../styles/records.css'

const EMPTY = { userId: null, schedules: [], personnel: [], defaultShifts: [] }
const SCHEDULE_ROLES = new Set(['operations', 'admin', 'chief', 'sysadmin'])

// Duty schedules and personnel roster from Supabase, kept live via Realtime.
// Write actions throw on failure so forms keep user input and show the server message.
export default function LiveScheduleProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const canRead = Boolean(userId && SCHEDULE_ROLES.has(account?.dbRole))
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState({ userId: null, text: '' })
  const latest = useRef(EMPTY)

  const refresh = useCallback(async () => {
    if (!canRead) return EMPTY
    const loaded = await loadScheduleData()
    const next = { userId, ...loaded }
    latest.current = next
    setData(next)
    return next
  }, [canRead, userId])

  useEffect(() => {
    if (!canRead) {
      latest.current = EMPTY
      return
    }
    let alive = true
    const run = () => {
      loadScheduleData()
        .then((loaded) => {
          if (!alive) return
          const next = { userId, ...loaded }
          latest.current = next
          setData(next)
        })
        .catch((err) => {
          if (alive) setNotice({ userId, text: err?.message || "Couldn't load duty schedules." })
        })
    }
    run()
    const stop = watchSchedules(run)
    return () => {
      alive = false
      stop()
    }
  }, [canRead, userId])

  const actions = useMemo(() => ({
    async saveSchedule(schedule) {
      const dbId = await saveDutySchedule(schedule, latest.current.personnel)
      const next = await refresh()
      return next.schedules.find((s) => s.dbId === dbId) ?? { ...schedule, dbId, id: schedule.id ?? dbId }
    },
    async removeSchedule(id) {
      const target = latest.current.schedules.find((s) => s.id === id)
      if (!target) throw new Error('Duty schedule not found.')
      await deleteDutySchedule(target.dbId)
      await refresh()
    },
  }), [refresh])

  const active = canRead && data.userId === userId ? data : EMPTY
  const visibleNotice = canRead && notice.userId === userId ? notice.text : ''
  const value = useMemo(
    () => ({
      schedules: active.schedules,
      personnel: active.personnel,
      defaultShifts: active.defaultShifts,
      ...actions,
    }),
    [active, actions],
  )

  return (
    <ScheduleContext.Provider value={value}>
      {children}
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </ScheduleContext.Provider>
  )
}
