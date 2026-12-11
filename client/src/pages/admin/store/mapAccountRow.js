import { ROLE_META } from '../../../session/profileMap.js'
import { fmtWhen } from '../../../utils/date.js'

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
  return DEPT_TO_DB_ROLE[deptName] ?? 'admin'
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
