import { useMemo, useReducer } from 'react'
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

export default function PcrStoreProvider({ children }) {
  const [state, dispatch] = useReducer(pcrReducer, initialState)

  const actions = useMemo(
    () => ({
      submitReport(fields) {
        const report = { ...fields, id: nextId(state.reports), submittedAt: new Date().toISOString() }
        dispatch({ type: 'report/add', report })
        return report
      },
    }),
    [state.reports],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <PcrStoreContext.Provider value={value}>{children}</PcrStoreContext.Provider>
}
