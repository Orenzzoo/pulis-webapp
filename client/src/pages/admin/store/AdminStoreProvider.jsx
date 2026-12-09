import { useMemo, useReducer, useState } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL_ISSUES } from '../data/mockAdmin.js'
import { useSchedule } from '../../../schedule/useSchedule.js'
import { assignmentsOn, scheduleOn, shiftsOn } from '../../../utils/schedule.js'
import { seedAttendance } from '../data/mockAttendance.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'
import { dayKey, statusOn } from '../utils/attendance.js'

const initialState = () => ({
  issues: PERSONNEL_ISSUES,
  formTemplates: FORM_TEMPLATES,
  formCategories: FORM_CATEGORIES,
})

// Admin-only state (attendance, issues, forms) plus the shared documents, requests and duty
// schedule, so admin pages keep reading everything from one useAdminStore(). Operations owns the
// schedule; here it only decides which shift each person is on today (`shiftId`, `shifts`).
export default function AdminStoreProvider({ children }) {
  const { schedules, personnel: roster } = useSchedule()
  const [state, dispatch] = useReducer(adminReducer, undefined, () => ({
    ...initialState(),
    // Days the schedule covers follow it; earlier days fall back to each person's usual batch.
    attendance: seedAttendance(roster, dayKey(), (date, p) =>
      scheduleOn(schedules, date) ? assignmentsOn(schedules, date)[p.id] : p.shiftId),
  }))
  const records = useRecords()
  const { account } = useSession()
  const currentUser = displayName(account)
  const department = account.department

  // The station date when the page loaded. Someone working across midnight sees the old date
  // until they reload, which is fine for a mock store.
  const [today] = useState(dayKey)

  // Each person's `status` is today's attendance, so the dashboard, schedule and Chief view keep
  // reading p.status as before.
  const shifts = useMemo(() => shiftsOn(schedules, today), [schedules, today])
  const personnel = useMemo(() => {
    const onShift = assignmentsOn(schedules, today)
    return roster.map((p) => ({ ...p, shiftId: onShift[p.id] ?? null, status: statusOn(state.attendance, today, p.id) }))
  }, [roster, schedules, state.attendance, today])

  const actions = useMemo(() => {
    const stamp = () => ({ by: currentUser, at: new Date().toISOString() })
    return {
      markAttendance: (change) => dispatch({ type: 'attendance/mark', ...change, ...stamp() }),
      markAllOnDuty: ({ date, personnelIds }) =>
        dispatch({ type: 'attendance/markAll', date, personnelIds, status: 'on-duty', ...stamp() }),
    }
  }, [currentUser])

  const value = useMemo(
    () => ({ ...state, personnel, shifts, schedules, today, ...records, currentUser, department, ...actions }),
    [state, personnel, shifts, schedules, today, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
