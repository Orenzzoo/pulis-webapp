import { useEffect, useMemo, useReducer, useRef } from 'react'
import { OpsStoreContext } from './context.js'
import { opsReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { ACTIVITIES, INTERVENTIONS, ROSTER, SECTORS } from '../data/mockOperations.js'
import { STATION } from '../../../data/station.js'

const initialState = {
  interventions: INTERVENTIONS,
  sectors: SECTORS,
  activities: ACTIVITIES,
  station: STATION,
  roster: ROSTER,
}

function nextId(items) {
  const max = Math.max(0, ...items.map((i) => Number(i.id.split('-')[1]) || 0))
  return `INT-${String(max + 1).padStart(4, '0')}`
}

// Offline fallback when client/.env is absent: in-memory sample interventions.
export default function MockOpsStoreProvider({ children }) {
  const [state, dispatch] = useReducer(opsReducer, initialState)
  const { account } = useSession()
  const currentUser = displayName(account)

  const listRef = useRef(state.interventions)
  useEffect(() => {
    listRef.current = state.interventions
  }, [state.interventions])

  const actions = useMemo(
    () => ({
      logIntervention(fields) {
        const item = { remarks: '', ...fields, id: nextId(listRef.current), endAt: null, loggedBy: currentUser }
        listRef.current = [item, ...listRef.current]
        dispatch({ type: 'intervention/add', item })
        return item
      },
      logOutIntervention: (id, endAt, remarks) => dispatch({ type: 'intervention/logout', id, endAt, remarks }),
      addSector: (name) => dispatch({ type: 'sector/add', name }),
    }),
    [currentUser],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <OpsStoreContext.Provider value={value}>{children}</OpsStoreContext.Provider>
}
