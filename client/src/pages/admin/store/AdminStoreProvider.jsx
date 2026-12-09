import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL_ISSUES } from '../data/mockAdmin.js'
import { ACCOUNTS } from '../data/mockAccounts.js'
import { useSchedule } from '../../../schedule/useSchedule.js'
import { assignmentsOn, scheduleOn, shiftsOn } from '../../../utils/schedule.js'
import { seedAttendance } from '../data/mockAttendance.js'
import { FORM_CATEGORIES, FORM_CATALOG } from '../data/formCatalog.js'
import { departmentRole } from '../utils/accounts.js'
import { dayKey, statusOn } from '../utils/attendance.js'

const initialState = (roster) => ({
  personnel: roster,
  issues: PERSONNEL_ISSUES,
  accounts: ACCOUNTS,
  formTemplates: FORM_CATALOG,
  formCategories: FORM_CATEGORIES,
})

function nextCode(prefix, items, field, width) {
  let max = 0
  for (const item of items) {
    const n = Number((item[field] ?? '').split('-')[1]) || 0
    if (n > max) max = n
  }
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}

function nowLabel() {
  const t = new Date().toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  return `Today · ${t}`
}

// Admin-only state (attendance, accounts, issues, forms) plus the shared documents, requests and
// duty schedule, so admin pages keep reading everything from one useAdminStore(). Operations owns
// the schedule; here it decides which shift each person is on today (`shiftId`, `shifts`).
export default function AdminStoreProvider({ children }) {
  const { schedules, personnel: roster } = useSchedule()
  const [state, dispatch] = useReducer(adminReducer, undefined, () => ({
    ...initialState(roster),
    // Days the schedule covers follow it; earlier days fall back to each person's usual batch.
    attendance: seedAttendance(roster, dayKey(), (date, p) =>
      scheduleOn(schedules, date) ? assignmentsOn(schedules, date)[p.id] : p.shiftId),
  }))
  const records = useRecords()
  const { account } = useSession()
  const currentUser = displayName(account)
  const department = account.department

  // Keep a ref to latest accounts/personnel so `actions` stays referentially stable across edits.
  const latestRef = useRef({ accounts: state.accounts, personnel: state.personnel })
  useEffect(() => {
    latestRef.current = { accounts: state.accounts, personnel: state.personnel }
  }, [state.accounts, state.personnel])

  // The station date when the page loaded. Someone working across midnight sees the old date
  // until they reload, which is fine for a mock store.
  const [today] = useState(dayKey)

  // Each person's `status` is today's attendance, so the dashboard, schedule and Chief view keep
  // reading p.status as before.
  const shifts = useMemo(() => shiftsOn(schedules, today), [schedules, today])
  const personnel = useMemo(() => {
    const onShift = assignmentsOn(schedules, today)
    return state.personnel.map((p) => ({ ...p, shiftId: onShift[p.id] ?? null, status: statusOn(state.attendance, today, p.id) }))
  }, [state.personnel, schedules, state.attendance, today])

  const actions = useMemo(() => {
    const stamp = () => ({ by: currentUser, at: new Date().toISOString() })
    return {
      markAttendance: (change) => dispatch({ type: 'attendance/mark', ...change, ...stamp() }),
      markAllOnDuty: ({ date, personnelIds }) =>
        dispatch({ type: 'attendance/markAll', date, personnelIds, status: 'on-duty', ...stamp() }),

      createAccount(fields) {
        const { accounts, personnel: roster } = latestRef.current
        const at = nowLabel()
        const created = {
          id: nextCode('U', accounts, 'id', 3),
          personnelId: nextCode('P', [...roster, ...accounts.map((a) => ({ id: a.personnelId }))], 'id', 4),
          username: fields.username.trim().toLowerCase(),
          rank: fields.rank ?? '',
          firstName: fields.firstName.trim(),
          lastName: fields.lastName.trim(),
          email: fields.email.trim(),
          mobile: fields.mobile.trim(),
          department: fields.department,
          role: departmentRole(fields.department),
          status: 'active',
          mustReset: true,
          isSelf: false,
          lastLogin: "Hasn't signed in yet",
          createdAt: 'Today',
          history: [{ action: 'Account created', by: currentUser, at }],
        }
        dispatch({ type: 'account/create', account: created })
        return created
      },

      updateAccount(id, fields) {
        dispatch({
          type: 'account/update',
          id,
          by: currentUser,
          at: nowLabel(),
          fields: {
            rank: fields.rank ?? '',
            firstName: fields.firstName.trim(),
            lastName: fields.lastName.trim(),
            department: fields.department,
            role: departmentRole(fields.department),
            username: fields.username.trim().toLowerCase(),
            email: fields.email.trim(),
            mobile: fields.mobile.trim(),
          },
        })
      },

      resetAccountPassword(id) {
        dispatch({ type: 'account/reset-password', id, by: currentUser, at: nowLabel() })
      },

      toggleAccountStatus(id) {
        dispatch({ type: 'account/toggle-status', id, by: currentUser, at: nowLabel() })
      },
    }
  }, [currentUser])

  const value = useMemo(
    () => ({ ...state, personnel, shifts, schedules, today, ...records, currentUser, department, ...actions }),
    [state, personnel, shifts, schedules, today, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
