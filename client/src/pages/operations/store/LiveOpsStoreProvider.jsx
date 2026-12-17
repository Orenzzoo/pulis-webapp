import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { OpsStoreContext } from './context.js'
import {
  addOpsSector,
  loadOperationsData,
  logIntervention as logInterventionRpc,
  logoutIntervention as logoutInterventionRpc,
  watchOperations,
} from './liveOpsApi.js'
import { ACTIVITIES } from '../data/mockOperations.js'
import { STATION } from '../../../data/station.js'
import { useSession } from '../../../session/useSession.js'
import '../../../styles/records.css'

const EMPTY = { userId: null, interventions: [], sectors: [], roster: [] }

// Operations sectors and interventions from Supabase, updated live via Realtime.
// Write actions throw on failure so forms keep their fields and show the server message.
export default function LiveOpsStoreProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const [data, setData] = useState(EMPTY)
  const [notice, setNotice] = useState({ userId: null, text: '' })
  const latest = useRef(EMPTY)

  const refresh = useCallback(async () => {
    if (!userId) return EMPTY
    const loaded = await loadOperationsData()
    const next = { userId, ...loaded }
    latest.current = next
    setData(next)
    return next
  }, [userId])

  useEffect(() => {
    if (!userId) {
      latest.current = EMPTY
      return
    }
    let alive = true
    const run = () => {
      loadOperationsData()
        .then((loaded) => {
          if (!alive) return
          const next = { userId, ...loaded }
          latest.current = next
          setData(next)
        })
        .catch((err) => {
          if (alive) setNotice({ userId, text: err?.message || "Couldn't load operations data." })
        })
    }
    run()
    const stop = watchOperations(run)
    return () => {
      alive = false
      stop()
    }
  }, [userId])

  const actions = useMemo(() => ({
    async logIntervention(fields) {
      const dbId = await logInterventionRpc(fields)
      const next = await refresh()
      return next.interventions.find((i) => i.dbId === dbId) ?? { ...fields, id: dbId, dbId, endAt: null }
    },
    async logOutIntervention(id, endAt, remarks) {
      const target = latest.current.interventions.find((i) => i.id === id)
      if (!target) throw new Error('Intervention report not found.')
      await logoutInterventionRpc(target.dbId, endAt, remarks)
      await refresh()
    },
    async addSector(name) {
      await addOpsSector(name)
      await refresh()
    },
  }), [refresh])

  const active = data.userId === userId ? data : EMPTY
  const loading = Boolean(userId && data.userId !== userId && notice.userId !== userId)
  const visibleNotice = userId && notice.userId === userId ? notice.text : ''
  const value = useMemo(
    () => ({
      interventions: active.interventions,
      sectors: active.sectors,
      activities: ACTIVITIES,
      station: STATION,
      roster: active.roster,
      loading,
      ...actions,
    }),
    [active, loading, actions],
  )

  return (
    <OpsStoreContext.Provider value={value}>
      {children}
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </OpsStoreContext.Provider>
  )
}
