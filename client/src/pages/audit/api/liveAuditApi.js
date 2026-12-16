import { supabase } from '../../../lib/supabase.js'
import {
  categoryActionPrefixes,
  dateBoundsManila,
  mapAuditRow,
  PAGE_SIZE,
  SYSTEM_USER_ID,
} from '../utils/auditLog.js'

const AUDIT_SELECT =
  'id, user_id, action, entity, entity_id, detail, ip, created_at, profiles(id, rank, first_name, last_name, username, is_active, departments(name))'

// Server-filtered, paginated read from public.audit_log (RLS: audit_log_read_oversight).
export async function loadAuditLog({
  page = 1,
  pageSize = PAGE_SIZE,
  userId = '',
  action = '',
  category = 'all',
  fromDate = '',
  toDate = '',
} = {}) {
  const from = Math.max(0, (page - 1) * pageSize)
  const to = from + pageSize - 1
  const { startIso, endIso } = dateBoundsManila(fromDate, toDate)

  let q = supabase
    .from('audit_log')
    .select(AUDIT_SELECT, { count: 'exact' })
    .order('created_at', { ascending: false })

  if (userId === SYSTEM_USER_ID) q = q.is('user_id', null)
  else if (userId) q = q.eq('user_id', userId)

  if (action) q = q.eq('action', action)
  else if (category && category !== 'all') {
    const prefixes = categoryActionPrefixes(category)
    if (prefixes.length === 1) q = q.like('action', `${prefixes[0]}%`)
    else if (prefixes.length > 1) q = q.or(prefixes.map((p) => `action.like.${p}%`).join(','))
  }

  if (startIso) q = q.gte('created_at', startIso)
  if (endIso) q = q.lte('created_at', endIso)

  const { data, count, error } = await q.range(from, to)
  if (error) throw new Error(error.message)

  return {
    entries: (data ?? []).map(mapAuditRow),
    total: count ?? 0,
  }
}

// Populates the User filter dropdown in live mode (includes disabled accounts so historical logs stay filterable).
export async function loadAuditActors() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, rank, first_name, last_name, username, is_active, departments(name)')
    .order('last_name', { ascending: true })

  if (error) throw new Error(error.message)
  return (data ?? []).map((p) => {
    const dept = Array.isArray(p.departments) ? p.departments[0] : p.departments
    const name = [p.rank, p.first_name, p.last_name].filter(Boolean).join(' ').trim() || p.username
    return {
      id: p.id,
      name,
      username: p.username ?? '',
      department: dept?.name ?? '',
      isActive: p.is_active !== false,
      isSystem: false,
    }
  })
}
