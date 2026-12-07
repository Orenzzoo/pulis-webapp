import { useMemo, useReducer } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { useRecords } from '../../../records/useRecords.js'
import { PERSONNEL, PERSONNEL_ISSUES, SHIFTS } from '../data/mockAdmin.js'
import { ACCOUNTS } from '../data/mockAccounts.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'
import { departmentRole } from '../utils/accounts.js'

const initialState = {
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  accounts: ACCOUNTS,
  formTemplates: FORM_TEMPLATES,
  formCategories: FORM_CATEGORIES,
}

function nextCode(prefix, items, field, width) {
  const max = Math.max(0, ...items.map((item) => Number((item[field] ?? '').split('-')[1]) || 0))
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}

function nowLabel() {
  const t = new Date().toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  return `Today · ${t}`
}

// Admin-only state (schedule, personnel, accounts, forms) plus the shared documents and requests, so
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

      createAccount(fields) {
        const at = nowLabel()
        const created = {
          id: nextCode('U', state.accounts, 'id', 3),
          personnelId: nextCode('P', [...state.personnel, ...state.accounts.map((a) => ({ id: a.personnelId }))], 'id', 4),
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
    }),
    [state.accounts, state.personnel, currentUser],
  )

  const value = useMemo(
    () => ({ ...state, ...records, currentUser, department, ...actions }),
    [state, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
