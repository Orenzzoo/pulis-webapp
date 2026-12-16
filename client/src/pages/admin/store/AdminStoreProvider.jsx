import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { isSupabaseEnabled } from '../../../lib/supabase.js'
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
import {
  createLiveAccount,
  loadLiveAccounts,
  resetLiveAccountPassword,
  toggleLiveAccountStatus,
  updateLiveAccount,
} from './liveAccountsApi.js'
import {
  loadLiveAttendanceAndIssues,
  markAllLiveOnDuty,
  markLiveAttendance,
  watchAttendanceAndIssues,
} from './liveAttendanceApi.js'
import { mapAttendanceRows, mapPersonnelIssues } from './mapAttendance.js'
import { mapAccountRow } from './mapAccountRow.js'

const EMPTY_LIVE_ATTENDANCE = { key: null, statusRows: [], issueRows: [], error: '' }
const ATTENDANCE_ROLES = new Set(['admin', 'chief', 'sysadmin'])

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
// When Supabase is configured, Admin accounts read public.profiles and mutate via the Edge Function;
// offline/CI runs stay on mockAccounts.js.
export default function AdminStoreProvider({ children }) {
  const { schedules, personnel: roster } = useSchedule()
  const [state, dispatch] = useReducer(adminReducer, undefined, () => ({
    ...initialState(roster),
    // Days the schedule covers follow it; earlier days fall back to each person's usual batch.
    attendance: seedAttendance(roster, dayKey(), (date, p) =>
      scheduleOn(schedules, date) ? assignmentsOn(schedules, date)[p.id] : p.shiftId),
  }))
  const records = useRecords()
  const { account, updateAccount: syncSessionAccount } = useSession()
  const accountId = account?.id ?? null
  const canManageAccounts = account?.role === 'Admin'
  const canReadAttendance = Boolean(isSupabaseEnabled && accountId && ATTENDANCE_ROLES.has(account?.dbRole))
  const currentUser = displayName(account)
  const department = account?.department ?? ''

  const [liveAttendanceData, setLiveAttendanceData] = useState(EMPTY_LIVE_ATTENDANCE)
  const [liveAccounts, setLiveAccounts] = useState({ key: null, list: [], error: '' })
  const [accountsTick, setAccountsTick] = useState(0)
  const liveAccountsKey = isSupabaseEnabled && canManageAccounts && accountId ? `${accountId}|${accountsTick}` : null

  const refreshAttendance = useCallback(async () => {
    if (!canReadAttendance) return EMPTY_LIVE_ATTENDANCE
    const loaded = await loadLiveAttendanceAndIssues()
    const next = { key: accountId, ...loaded, error: '' }
    setLiveAttendanceData(next)
    return next
  }, [canReadAttendance, accountId])

  useEffect(() => {
    if (!canReadAttendance) return undefined
    let alive = true
    const run = () => {
      loadLiveAttendanceAndIssues()
        .then((loaded) => {
          if (alive) setLiveAttendanceData({ key: accountId, ...loaded, error: '' })
        })
        .catch((err) => {
          if (alive) {
            setLiveAttendanceData((prev) => ({
              ...prev,
              key: accountId,
              error: err instanceof Error && err.message ? err.message : "Couldn't load attendance.",
            }))
          }
        })
    }
    run()
    const stop = watchAttendanceAndIssues(run)
    return () => {
      alive = false
      stop()
    }
  }, [canReadAttendance, accountId])

  useEffect(() => {
    if (!liveAccountsKey) return undefined
    let active = true
    loadLiveAccounts(accountId)
      .then((list) => {
        if (active) setLiveAccounts({ key: liveAccountsKey, list, error: '' })
      })
      .catch((err) => {
        if (active) {
          setLiveAccounts((prev) => ({
            key: liveAccountsKey,
            list: prev.list,
            error: err instanceof Error && err.message ? err.message : "Couldn't load accounts.",
          }))
        }
      })
    return () => {
      active = false
    }
  }, [liveAccountsKey, accountId])

  const accounts = isSupabaseEnabled && canManageAccounts ? liveAccounts.list : state.accounts
  const accountsLoading = Boolean(liveAccountsKey && liveAccounts.key !== liveAccountsKey)
  const accountsError = isSupabaseEnabled && canManageAccounts ? liveAccounts.error : ''

  const basePersonnel = isSupabaseEnabled ? roster : state.personnel

  // Keep a ref to latest accounts/personnel so `actions` stays referentially stable across edits.
  const latestRef = useRef({ accounts, personnel: basePersonnel })
  useEffect(() => {
    latestRef.current = { accounts, personnel: basePersonnel }
  }, [accounts, basePersonnel])

  const refreshAccounts = useCallback(async () => {
    if (!isSupabaseEnabled || !canManageAccounts || !accountId) return latestRef.current.accounts
    const list = await loadLiveAccounts(accountId)
    setLiveAccounts({ key: `${accountId}|${accountsTick}`, list, error: '' })
    return list
  }, [canManageAccounts, accountId, accountsTick])

  const reloadAccounts = useCallback(() => {
    setAccountsTick((t) => t + 1)
  }, [])

  // The station date when the page loaded. Someone working across midnight sees the old date
  // until they reload, which is fine for a mock store.
  const [today] = useState(dayKey)

  const activeLiveAttendance = canReadAttendance && liveAttendanceData.key === accountId ? liveAttendanceData : EMPTY_LIVE_ATTENDANCE
  const mappedLiveAttendance = useMemo(
    () => mapAttendanceRows(activeLiveAttendance.statusRows, basePersonnel),
    [activeLiveAttendance.statusRows, basePersonnel],
  )
  const mappedLiveIssues = useMemo(
    () => mapPersonnelIssues(activeLiveAttendance.issueRows, today),
    [activeLiveAttendance.issueRows, today],
  )
  const attendance = isSupabaseEnabled ? mappedLiveAttendance : state.attendance
  const issues = isSupabaseEnabled ? mappedLiveIssues : state.issues
  const attendanceError = canReadAttendance ? activeLiveAttendance.error : ''

  // Each person's `status` is today's attendance, so the dashboard, schedule and Chief view keep
  // reading p.status as before.
  const shifts = useMemo(() => shiftsOn(schedules, today), [schedules, today])
  const personnel = useMemo(() => {
    const onShift = assignmentsOn(schedules, today)
    return basePersonnel.map((p) => ({ ...p, shiftId: onShift[p.id] ?? null, status: statusOn(attendance, today, p.id) }))
  }, [basePersonnel, schedules, attendance, today])

  const actions = useMemo(() => {
    const stamp = () => ({ by: currentUser, at: new Date().toISOString() })
    return {
      async markAttendance(change) {
        if (isSupabaseEnabled) {
          const person = latestRef.current.personnel.find((p) => p.id === change.personnelId)
          if (!person?.dbId) throw new Error('Personnel member not found.')
          await markLiveAttendance({
            date: change.date,
            personnelDbId: person.dbId,
            status: change.status,
            note: change.note,
          })
          await refreshAttendance()
          return
        }
        dispatch({ type: 'attendance/mark', ...change, ...stamp() })
      },
      async markAllOnDuty({ date, personnelIds }) {
        if (isSupabaseEnabled) {
          const idMap = new Map(latestRef.current.personnel.map((p) => [p.id, p.dbId]))
          const uuids = (personnelIds ?? []).map((id) => idMap.get(id)).filter(Boolean)
          if (uuids.length === 0) return
          await markAllLiveOnDuty({ date, personnelDbIds: uuids })
          await refreshAttendance()
          return
        }
        dispatch({ type: 'attendance/markAll', date, personnelIds, status: 'on-duty', ...stamp() })
      },

      refreshAccounts: reloadAccounts,

      async createAccount(fields) {
        if (isSupabaseEnabled) {
          const res = await createLiveAccount(fields)
          const list = await refreshAccounts()
          const username = fields.username.trim().toLowerCase()
          const created =
            (res.profile ? mapAccountRow(res.profile, accountId) : null) ??
            list.find((a) => a.id === res.id || a.username.toLowerCase() === username) ?? {
              id: res.id ?? '',
              rank: fields.rank ?? '',
              firstName: fields.firstName.trim(),
              lastName: fields.lastName.trim(),
              department: fields.department,
              username,
            }
          return { ...created, tempPassword: res.tempPassword ?? res.password ?? fields.password.trim() }
        }

        const { accounts: currentAccounts, personnel: currentRoster } = latestRef.current
        const at = nowLabel()
        const created = {
          id: nextCode('U', currentAccounts, 'id', 3),
          personnelId: nextCode('P', [...currentRoster, ...currentAccounts.map((a) => ({ id: a.personnelId }))], 'id', 4),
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
        latestRef.current = { ...latestRef.current, accounts: [created, ...currentAccounts] }
        dispatch({ type: 'account/create', account: created })
        return { ...created, tempPassword: fields.password.trim() }
      },

      async updateAccount(id, fields) {
        const target = latestRef.current.accounts.find((a) => a.id === id)
        const isSelf = Boolean(target?.isSelf || (accountId && id === accountId))
        const selfPatch = {
          rank: fields.rank ?? '',
          firstName: fields.firstName.trim(),
          lastName: fields.lastName.trim(),
          email: fields.email.trim(),
          mobile: fields.mobile.trim(),
        }
        if (isSupabaseEnabled) {
          await updateLiveAccount(id, isSelf && target ? { ...fields, department: target.department } : fields)
          await refreshAccounts()
          if (isSelf) await syncSessionAccount(selfPatch, { localOnly: true })
          return
        }

        const nextDept = isSelf && target ? target.department : fields.department
        dispatch({
          type: 'account/update',
          id,
          by: currentUser,
          at: nowLabel(),
          fields: {
            ...selfPatch,
            department: nextDept,
            role: departmentRole(nextDept),
            username: fields.username.trim().toLowerCase(),
          },
        })
        if (isSelf) syncSessionAccount(selfPatch, { localOnly: true })
      },

      async resetAccountPassword(id, tempPassword) {
        const target = latestRef.current.accounts.find((a) => a.id === id)
        if (target?.isSelf || (accountId && id === accountId)) {
          throw new Error('Use your profile menu to change your own password.')
        }
        if (isSupabaseEnabled) {
          const res = await resetLiveAccountPassword(id, tempPassword)
          await refreshAccounts()
          return { tempPassword: res.tempPassword ?? res.password ?? tempPassword }
        }

        dispatch({ type: 'account/reset-password', id, by: currentUser, at: nowLabel() })
        return { tempPassword }
      },

      async toggleAccountStatus(id) {
        if (isSupabaseEnabled) {
          const target = latestRef.current.accounts.find((a) => a.id === id)
          if (!target) return
          if (target.isSelf) throw new Error('You cannot disable your own signed-in account.')
          await toggleLiveAccountStatus(id, target.status !== 'active')
          await refreshAccounts()
          return
        }

        dispatch({ type: 'account/toggle-status', id, by: currentUser, at: nowLabel() })
      },
    }
  }, [currentUser, accountId, refreshAccounts, reloadAccounts, refreshAttendance, syncSessionAccount])

  const value = useMemo(
    () => ({
      ...state,
      attendance,
      attendanceError,
      issues,
      accounts,
      accountsLoading,
      accountsError,
      personnel,
      shifts,
      schedules,
      today,
      ...records,
      currentUser,
      department,
      ...actions,
    }),
    [state, attendance, attendanceError, issues, accounts, accountsLoading, accountsError, personnel, shifts, schedules, today, records, currentUser, department, actions],
  )
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
