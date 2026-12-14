import { useEffect, useMemo, useReducer, useRef } from 'react'
import { PcrStoreContext } from './context.js'
import { pcrReducer } from './reducer.js'
import { ACTIVITY_TYPES, REPORTS, ROSTER } from '../data/mockPcr.js'
import { STATION } from '../../../data/station.js'

const initialState = {
  reports: REPORTS,
  activityTypes: ACTIVITY_TYPES,
  roster: ROSTER,
  station: STATION,
}

function nextId(items) {
  const max = Math.max(0, ...items.map((r) => Number(r.id.split('-')[1]) || 0))
  return `PCR-${String(max + 1).padStart(4, '0')}`
}

// Offline fallback when client/.env is absent: in-memory sample PCR daily reports.
export default function MockPcrStoreProvider({ children }) {
  const [state, dispatch] = useReducer(pcrReducer, initialState)

  const listRef = useRef(state.reports)
  useEffect(() => {
    listRef.current = state.reports
  }, [state.reports])

  const actions = useMemo(
    () => ({
      submitReport(fields) {
        const report = { ...fields, id: nextId(listRef.current), submittedAt: new Date().toISOString() }
        listRef.current = [report, ...listRef.current]
        dispatch({ type: 'report/add', report })
        return report
      },
    }),
    [],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <PcrStoreContext.Provider value={value}>{children}</PcrStoreContext.Provider>
}
