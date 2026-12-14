import { useCallback, useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { PcrStoreContext } from './context.js'
import { loadPcrData, submitPcrReport, watchPcr } from './livePcrApi.js'
import { ACTIVITY_TYPES } from '../data/mockPcr.js'
import { STATION } from '../../../data/station.js'
import { useSession } from '../../../session/useSession.js'
import '../../../styles/records.css'

const EMPTY = { userId: null, reports: [], roster: [] }

// PCR daily activity reports from Supabase, updated live via Realtime.
// submitReport() throws on server failure so the form keeps its fields and shows why.
export default function LivePcrStoreProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState('')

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
          if (alive) setNotice(err.message)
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
      const dbId = await submitPcrReport(fields)
      const next = await refresh()
      return next.reports.find((r) => r.dbId === dbId) ?? { ...fields, id: dbId, dbId, submittedAt: new Date().toISOString() }
    },
  }), [refresh])

  const active = data.userId === userId ? data : EMPTY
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
      {notice && (
        <div className="records-notice" role="alert">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </PcrStoreContext.Provider>
  )
}
