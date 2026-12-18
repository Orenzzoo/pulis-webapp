import { useCallback, useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { PcrStoreContext } from './context.js'
import { loadPcrData, submitPcrReport, watchPcr } from './livePcrApi.js'
import { refreshNotice, submitThenRefresh } from './submitReport.js'
import { ACTIVITY_TYPES } from '../data/mockPcr.js'
import { STATION } from '../../../data/station.js'
import { useSession } from '../../../session/useSession.js'
import '../../../styles/records.css'

const EMPTY = { userId: null, reports: [], roster: [] }

// PCR daily activity reports from Supabase, updated live via Realtime.
// submitReport() throws only when the write fails, so the form keeps its fields and shows why. A
// write that succeeded but whose list reload failed still counts as submitted (submitReport.js).
export default function LivePcrStoreProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState({ userId: null, text: '' })

  const refresh = useCallback(async () => {
    if (!userId) return EMPTY
    const loaded = await loadPcrData()
    const next = { userId, ...loaded }
    setData(next)
    return next
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let alive = true
    const run = () => {
      loadPcrData()
        .then((loaded) => {
          if (!alive) return
          setData({ userId, ...loaded })
        })
        .catch((err) => {
          if (alive) setNotice({ userId, text: err?.message || "Couldn't load PCR data." })
        })
    }
    run()
    const stop = watchPcr(run)
    return () => {
      alive = false
      stop()
    }
  }, [userId])

  const actions = useMemo(() => ({
    async submitReport(fields) {
      const { report, refreshError } = await submitThenRefresh(fields, { submit: submitPcrReport, refresh })
      if (refreshError) setNotice({ userId, text: refreshNotice(refreshError) })
      return report
    },
  }), [refresh, userId])

  const active = data.userId === userId ? data : EMPTY
  const visibleNotice = userId && notice.userId === userId ? notice.text : ''
  const value = useMemo(
    () => ({
      reports: active.reports,
      activityTypes: ACTIVITY_TYPES,
      roster: active.roster,
      station: STATION,
      ...actions,
    }),
    [active, actions],
  )

  return (
    <PcrStoreContext.Provider value={value}>
      {children}
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </PcrStoreContext.Provider>
  )
}
