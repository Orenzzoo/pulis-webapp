import { ROLE_META } from '../../../session/profileMap.js'
import { fmtWhen } from '../../../utils/date.js'
import { actionInfo } from '../../audit/utils/auditLog.js'

// Maps UI department names to public.profiles.role codes (001_schema.sql).
const DEPT_TO_DB_ROLE = {
  'Admin Dept': 'admin',
  'Operations Dept': 'operations',
  'PCR Dept': 'pcr',
  'Office of the Chief': 'chief',
  'Logistics Dept': 'logistics',
  'Police Clearance Dept': 'police_clearance',
  'TOC Dept': 'toc',
  'Inves Dept': 'inves',
  'HRAU Dept': 'hrau',
  'WCPD Dept': 'wcpd',
}

export function dbRoleForDepartment(deptName) {
  const role = DEPT_TO_DB_ROLE[deptName]
  if (!role) throw new Error(`Unknown department: ${deptName || '(none)'}`)
  return role
}

// Normalizes a public.profiles row (joined with departments and personnel) into the Accounts UI shape.
export function mapAccountRow(row, currentUserId = null) {
  const dept = Array.isArray(row.departments) ? row.departments[0] : row.departments
  const person = Array.isArray(row.personnel) ? row.personnel[0] : row.personnel
  const roleLabel = ROLE_META[row.role]?.role ?? row.role ?? ''
  const createdLabel = row.created_at ? fmtWhen(row.created_at) : '—'
  const lastLoginLabel = row.last_login_at ? fmtWhen(row.last_login_at) : "Hasn't signed in yet"

  const history = Array.isArray(row.history)
    ? row.history
    : [
        ...(row.created_at ? [{ action: 'Account created', by: 'System', at: createdLabel }] : []),
        ...(row.last_login_at ? [{ action: 'Last sign-in recorded', by: row.username ?? 'User', at: lastLoginLabel }] : []),
      ]

  return {
    id: row.id,
    personnelId: person?.badge_no ?? row.personnel_id ?? '',
    username: row.username ?? '',
    rank: row.rank ?? '',
    firstName: row.first_name ?? '',
    lastName: row.last_name ?? '',
    email: row.email ?? '',
    mobile: row.mobile ?? '',
    department: dept?.name ?? '',
    departmentId: row.department_id ?? null,
    role: roleLabel,
    dbRole: row.role ?? '',
    status: row.is_active === false ? 'inactive' : 'active',
    mustReset: Boolean(row.must_reset),
    isSelf: Boolean(currentUserId && row.id === currentUserId),
    lastLogin: lastLoginLabel,
    createdAt: createdLabel,
    history,
  }
}

function actorLabel(row) {
  if (!row.user_id) return 'System'
  const actor = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
  if (!actor) return 'Unknown user'
  const full = [actor.rank, actor.first_name, actor.last_name].filter(Boolean).join(' ').trim()
  return full || actor.username || 'Unknown user'
}

// Maps public.audit_log rows for one account into the chronological (oldest-first) timeline
// rendered by AccountDetailModal (which reverses for newest-first display).
// Seeded demo accounts predating manage-accounts keep their Account created baseline line.
export function mapAccountHistoryRows(rows = [], account = null) {
  const ordered = [...rows].sort((a, b) => {
    const ta = a?.created_at ? new Date(a.created_at).getTime() : 0
    const tb = b?.created_at ? new Date(b.created_at).getTime() : 0
    return ta - tb
  })

  const entries = ordered.map((row) => ({
    id: row.id,
    action: actionInfo(row.action).label,
    by: actorLabel(row),
    at: row.created_at ? fmtWhen(row.created_at) : '—',
  }))

  const hasCreated = ordered.some((row) => row.action === 'account.created')
  if (!hasCreated && account?.createdAt && account.createdAt !== '—') {
    entries.unshift({
      id: 'baseline-created',
      action: 'Account created',
      by: 'System',
      at: account.createdAt,
    })
  }

  return entries
}
