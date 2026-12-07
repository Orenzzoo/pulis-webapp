import { useMemo, useReducer, useState } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL, PERSONNEL_ISSUES, SHIFTS } from '../data/mockAdmin.js'
import { seedAttendance } from '../data/mockAttendance.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'
import { dayKey, statusOn } from '../utils/attendance.js'

const initialState = () => ({
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  attendance: seedAttendance(PERSONNEL, dayKey()),
  formTemplates: FORM_TEMPLATES,
  formCategories: FORM_CATEGORIES,
})

// Admin-only state (schedule, personnel, attendance, forms) plus the shared documents and
// requests, so admin pages keep reading everything from one useAdminStore().
export default function AdminStoreProvider({ children }) {
  const [state, dispatch] = useReducer(adminReducer, undefined, initialState)
  const records = useRecords()
  const { account } = useSession()
  const currentUser = displayName(account)
  const department = account.department

  // The station date when the page loaded. Someone working across midnight sees the old date
  // until they reload, which is fine for a mock store.
  const [today] = useState(dayKey)

  // Each person's `status` is today's attendance, so the dashboard, schedule and Chief view keep
  // reading p.status as before.
  const personnel = useMemo(
    () => state.personnel.map((p) => ({ ...p, status: statusOn(state.attendance, today, p.id) })),
    [state.personnel, state.attendance, today],
  )

  const actions = useMemo(() => {
    const stamp = () => ({ by: currentUser, at: new Date().toISOString() })
    return {
      saveShift: (change) => dispatch({ type: 'shift/save', ...change }),
      markAttendance: (change) => dispatch({ type: 'attendance/mark', ...change, ...stamp() }),
      markAllOnDuty: ({ date, personnelIds }) =>
        dispatch({ type: 'attendance/markAll', date, personnelIds, status: 'on-duty', ...stamp() }),
    }
  }, [currentUser])

  const value = useMemo(
    () => ({ ...state, personnel, today, ...records, currentUser, department, ...actions }),
    [state, personnel, today, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
