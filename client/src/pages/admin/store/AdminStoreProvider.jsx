import { useMemo, useReducer } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL, PERSONNEL_ISSUES, SHIFTS } from '../data/mockAdmin.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'

const initialState = {
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  formTemplates: FORM_TEMPLATES,
  formCategories: FORM_CATEGORIES,
}

// Admin-only state (schedule, personnel, forms) plus the shared documents and requests, so
// admin pages keep reading everything from one useAdminStore().
export default function AdminStoreProvider({ children }) {
  const [state, dispatch] = useReducer(adminReducer, initialState)
  const records = useRecords()
  const { account } = useSession()
  const currentUser = displayName(account)
  const department = account.department

  const actions = useMemo(
    () => ({
      saveShift: (change) => dispatch({ type: 'shift/save', ...change }),
    }),
    [],
  )

  const value = useMemo(
    () => ({ ...state, ...records, currentUser, department, ...actions }),
    [state, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
