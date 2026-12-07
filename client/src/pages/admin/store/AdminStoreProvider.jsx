import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL, PERSONNEL_ISSUES, SHIFTS } from '../data/mockAdmin.js'
import { ACCOUNTS } from '../data/mockAccounts.js'
import { seedAttendance } from '../data/mockAttendance.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'
import { departmentRole } from '../utils/accounts.js'
import { dayKey, statusOn } from '../utils/attendance.js'

const initialState = () => ({
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  accounts: ACCOUNTS,
  attendance: seedAttendance(PERSONNEL, dayKey()),
  formTemplates: FORM_TEMPLATES,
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

// Admin-only state (schedule, personnel, accounts, attendance, forms) plus the shared documents
// and requests, so admin pages keep reading everything from one useAdminStore().
export default function AdminStoreProvider({ children }) {
  const [state, dispatch] = useReducer(adminReducer, undefined, initialState)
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
    () => ({ ...state, personnel, today, ...records, currentUser, department, ...actions }),
    [state, personnel, today, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
