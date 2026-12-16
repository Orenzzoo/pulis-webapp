// Maps database role codes (public.profiles.role) to the UI role label and home route.
export const ROLE_META = {
  admin: { role: 'Admin', home: '/admin' },
  operations: { role: 'Operations', home: '/operations' },
  pcr: { role: 'PCR', home: '/pcr' },
  chief: { role: 'Chief', home: '/chief' },
  logistics: { role: 'Logistics', home: '/logistics' },
  police_clearance: { role: 'Police Clearance', home: '/clearance' },
  toc: { role: 'TOC', home: '/toc' },
  inves: { role: 'Inves', home: '/inves' },
  hrau: { role: 'HRAU', home: '/hrau' },
  wcpd: { role: 'WCPD', home: '/wcpd' },
  sysadmin: { role: 'Admin', home: '/admin' },
}

// Staff type a bare username ("ops.staff") on the login screen; Supabase Auth expects an email.
export function toAuthEmail(input) {
  const cleaned = (input ?? '').trim().toLowerCase()
  if (!cleaned) return ''
  return cleaned.includes('@') ? cleaned : `${cleaned}@pulis.local`
}

export function mapProfileRow(row) {
  if (!row) return null
  const meta = ROLE_META[row.role]
  if (!meta) return null
  return {
    id: row.id,
    username: row.username,
    rank: row.rank ?? '',
    firstName: row.first_name ?? '',
    lastName: row.last_name ?? '',
    email: row.email ?? '',
    mobile: row.mobile ?? '',
    department: row.departments?.name ?? '',
    departmentId: row.department_id ?? null,
    role: meta.role,
    dbRole: row.role,
    home: meta.home,
    mustReset: Boolean(row.must_reset),
  }
}

// Self-service profile edits allowed by 009_accounts_live.sql (profiles_update_self).
// Username stays locked so public.profiles.username never drifts from auth.users.email.
export function buildSelfProfilePatch(fields = {}) {
  const patch = {}
  if (fields.rank !== undefined) patch.rank = fields.rank
  if (fields.firstName !== undefined) patch.first_name = fields.firstName
  if (fields.lastName !== undefined) patch.last_name = fields.lastName
  if (fields.email !== undefined) patch.email = fields.email
  if (fields.mobile !== undefined) patch.mobile = fields.mobile
  return patch
}
