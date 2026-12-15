import { supabase } from '../../../lib/supabase.js'
import { dbRoleForDepartment, mapAccountHistoryRows, mapAccountRow } from './mapAccountRow.js'

// Edge Function name for privileged auth.users + public.profiles mutations.
// Kept in one place (and overridable via VITE_ACCOUNTS_FUNCTION) so aligning with the backend contract is a 1-file edit.
const ACCOUNTS_FUNCTION = import.meta.env?.VITE_ACCOUNTS_FUNCTION || 'manage-accounts'

const PROFILES_SELECT =
  'id, username, rank, first_name, last_name, email, mobile, role, is_active, must_reset, last_login_at, created_at, department_id, personnel_id, departments(name), personnel(badge_no)'

const ACCOUNT_HISTORY_SELECT =
  'id, user_id, action, entity, entity_id, created_at, profiles(rank, first_name, last_name, username)'

export async function loadLiveAccounts(currentUserId) {
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILES_SELECT)
    .order('last_name', { ascending: true })
    .order('first_name', { ascending: true })

  if (error) throw new Error(error.message)
  return (data ?? []).map((row) => mapAccountRow(row, currentUserId))
}

export async function loadLiveAccountHistory(accountId, account = null) {
  const { data, error } = await supabase
    .from('audit_log')
    .select(ACCOUNT_HISTORY_SELECT)
    .in('entity', ['profile', 'auth'])
    .eq('entity_id', accountId)
    .order('created_at', { ascending: false })
    .limit(50)

  if (error) throw new Error(error.message)
  return mapAccountHistoryRows(data ?? [], account)
}

async function extractFunctionError(error, data) {
  if (data && typeof data === 'object' && typeof data.error === 'string' && data.error) {
    return data.error
  }
  const ctx = error?.context
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = await ctx.json()
      if (body && typeof body.error === 'string' && body.error) return body.error
      if (body && typeof body.message === 'string' && body.message) return body.message
    } catch {
      // fall back to error.message below
    }
  }
  return error?.message || "Couldn't reach the account service. Please try again."
}

async function invokeAccountAction(body) {
  const { data, error } = await supabase.functions.invoke(ACCOUNTS_FUNCTION, { body })
  if (error || data?.error) {
    throw new Error(await extractFunctionError(error, data))
  }
  return data ?? {}
}

export async function createLiveAccount(fields) {
  return invokeAccountAction({
    action: 'create',
    rank: fields.rank ?? '',
    firstName: fields.firstName.trim(),
    lastName: fields.lastName.trim(),
    department: fields.department,
    role: dbRoleForDepartment(fields.department),
    username: fields.username.trim().toLowerCase(),
    password: fields.password.trim(),
    email: fields.email.trim(),
    mobile: fields.mobile.trim(),
  })
}

export async function updateLiveAccount(id, fields) {
  return invokeAccountAction({
    action: 'update',
    id,
    rank: fields.rank ?? '',
    firstName: fields.firstName.trim(),
    lastName: fields.lastName.trim(),
    department: fields.department,
    role: dbRoleForDepartment(fields.department),
    username: fields.username.trim().toLowerCase(),
    email: fields.email.trim(),
    mobile: fields.mobile.trim(),
  })
}

export async function resetLiveAccountPassword(id, tempPassword) {
  return invokeAccountAction({
    action: 'reset-password',
    id,
    password: tempPassword?.trim() || undefined,
  })
}

export async function toggleLiveAccountStatus(id, isActive) {
  return invokeAccountAction({
    action: 'toggle-status',
    id,
    isActive,
  })
}
