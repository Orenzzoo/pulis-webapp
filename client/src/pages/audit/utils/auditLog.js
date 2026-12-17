// Pure formatting, mapping, and filtering helpers for the read-only Audit Log viewer.
// Used by both live Supabase reads (public.audit_log) and the offline mock fallback.

import { DOC_STATUS } from '../../../utils/documents.js'

export const PAGE_SIZE = 20
export const SYSTEM_USER_ID = '__system__'

export const AUDIT_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'auth', label: 'Auth' },
  { id: 'document', label: 'Documents' },
  { id: 'request', label: 'Requests' },
  { id: 'account', label: 'Accounts' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'announcement', label: 'Announcements' },
  { id: 'operations', label: 'Operations' },
  { id: 'pcr', label: 'PCR' },
  { id: 'message', label: 'Messages' },
]

export const ACTION_META = {
  'auth.login': { label: 'Signed in', category: 'auth', tone: 'ok' },
  'auth.logout': { label: 'Signed out', category: 'auth', tone: 'neutral' },
  'auth.password_changed': { label: 'Changed password', category: 'auth', tone: 'info' },
  'document.upload': { label: 'Uploaded document', category: 'document', tone: 'info' },
  'document.view': { label: 'Viewed document', category: 'document', tone: 'neutral', clientReported: true },
  'document.download': { label: 'Downloaded document', category: 'document', tone: 'neutral', clientReported: true },
  'document.status_change': { label: 'Updated document status', category: 'document', tone: 'info' },
  'document.approve': { label: 'Approved routed document', category: 'document', tone: 'ok' },
  'document.sign_off': { label: 'Signed off document', category: 'document', tone: 'ok' },
  'document.return': { label: 'Returned document', category: 'document', tone: 'warn' },
  'document.resend': { label: 'Resent document', category: 'document', tone: 'info' },
  'document.printed': { label: 'Marked document printed', category: 'document', tone: 'neutral' },
  'document.issue': { label: 'Issued memo or order', category: 'document', tone: 'info' },
  'document.acknowledge': { label: 'Acknowledged issuance', category: 'document', tone: 'ok' },
  'request.create': { label: 'Created document request', category: 'request', tone: 'info' },
  'request.start': { label: 'Started request', category: 'request', tone: 'info' },
  'request.release': { label: 'Released request', category: 'request', tone: 'ok' },
  'request.decline': { label: 'Declined request', category: 'request', tone: 'danger' },
  'account.created': { label: 'Created account', category: 'account', tone: 'ok' },
  'account.updated': { label: 'Updated account', category: 'account', tone: 'info' },
  'account.password_reset': { label: 'Reset account password', category: 'account', tone: 'warn' },
  'account.disabled': { label: 'Disabled account', category: 'account', tone: 'danger' },
  'account.enabled': { label: 'Enabled account', category: 'account', tone: 'ok' },
  'profile.signature_saved': { label: 'Saved sign-off signature', category: 'account', tone: 'info' },
  'schedule.save': { label: 'Saved duty schedule', category: 'schedule', tone: 'info' },
  'schedule.delete': { label: 'Deleted duty schedule', category: 'schedule', tone: 'danger' },
  'attendance.mark': { label: 'Marked attendance', category: 'attendance', tone: 'info' },
  'attendance.mark_all': { label: 'Marked batch on duty', category: 'attendance', tone: 'ok' },
  'announcement.post': { label: 'Posted announcement', category: 'announcement', tone: 'info' },
  'announcement.read': { label: 'Read announcement', category: 'announcement', tone: 'ok' },
  'sector.add': { label: 'Added ops sector', category: 'operations', tone: 'info' },
  'intervention.log': { label: 'Logged intervention', category: 'operations', tone: 'info' },
  'intervention.logout': { label: 'Logged out intervention', category: 'operations', tone: 'ok' },
  'pcr.submit': { label: 'Submitted PCR report', category: 'pcr', tone: 'info' },
  'message.send': { label: 'Sent message', category: 'message', tone: 'neutral' },
}

const ENTITY_LABELS = {
  auth: 'Session',
  session: 'Session',
  document: 'Document',
  documents: 'Document',
  document_request: 'Request',
  request: 'Request',
  profile: 'Account',
  profiles: 'Account',
  account: 'Account',
  duty_schedule: 'Schedule',
  schedule: 'Schedule',
  announcement: 'Announcement',
  ops_sector: 'Ops sector',
  ops_intervention: 'Intervention',
  pcr_report: 'PCR report',
  message: 'Message',
  personnel: 'Personnel',
  daily_status: 'Attendance',
}

const DETAIL_KEY_LABELS = {
  title: 'Title',
  ref_no: 'Reference no.',
  refNo: 'Reference no.',
  code: 'Code',
  doc_code: 'Document code',
  req_code: 'Request code',
  status: 'Status',
  from: 'Previous status',
  to: 'New status',
  department: 'Department',
  to_department: 'Target department',
  to_departments: 'Issued to',
  username: 'Username',
  target_username: 'Target account',
  target_name: 'Target person',
  role: 'Role',
  file_name: 'File',
  fileName: 'File',
  reason: 'Reason',
  note: 'Note',
  source: 'Recorded by',
  priority: 'Priority',
  range: 'Date range',
  sector: 'Sector',
  location: 'Location',
  report_date: 'Report date',
  activities: 'Activities',
  date: 'Date',
  marked_count: 'Personnel marked',
}

const CATEGORY_IDS = new Set(AUDIT_CATEGORIES.map((c) => c.id))
const MANILA_FULL = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
})

function humanizeToken(raw) {
  const text = String(raw ?? '').trim().replace(/[._-]+/g, ' ')
  if (!text) return 'Unknown'
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function actionInfo(action) {
  const key = String(action ?? '').trim()
  if (ACTION_META[key]) return ACTION_META[key]
  const prefix = key.split('.')[0]
  return {
    label: humanizeToken(key.includes('.') ? key.slice(key.indexOf('.') + 1) : key),
    category: CATEGORY_IDS.has(prefix) ? prefix : 'all',
    tone: 'neutral',
    clientReported: false,
  }
}

// Action prefixes that belong to a UI category, used by live Supabase queries so categories
// whose action names use different prefixes (e.g. operations -> sector.*, intervention.*) match.
export function categoryActionPrefixes(category) {
  if (!category || category === 'all') return []
  const prefixes = new Set([`${category}.`])
  for (const [action, meta] of Object.entries(ACTION_META)) {
    if (meta.category === category && action.includes('.')) {
      prefixes.add(`${action.slice(0, action.indexOf('.') + 1)}`)
    }
  }
  return [...prefixes]
}

export function formatEntity(entity) {
  const key = String(entity ?? '').trim().toLowerCase()
  return ENTITY_LABELS[key] ?? humanizeToken(entity)
}

export function isClientReported(entry) {
  if (!entry) return false
  return entry.detail?.source === 'client' || Boolean(actionInfo(entry.action).clientReported)
}

export function fmtManilaFull(iso) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return `${MANILA_FULL.format(date)} PHT`
}

// Convert YYYY-MM-DD inputs into exact Asia/Manila (+08:00) boundaries for filtering.
export function dateBoundsManila(fromDate, toDate) {
  const valid = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? '')
  return {
    startIso: valid(fromDate) ? `${fromDate}T00:00:00.000+08:00` : null,
    endIso: valid(toDate) ? `${toDate}T23:59:59.999+08:00` : null,
  }
}

function profileDisplayName(profile) {
  const parts = [profile.rank, profile.first_name, profile.last_name].filter(Boolean)
  return parts.join(' ').trim() || profile.username || 'Unknown user'
}

// Map a public.audit_log row (joined with profiles) into the normalized UI entry shape.
export function mapAuditRow(row) {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles
  let actor
  if (!row.user_id) {
    actor = { id: SYSTEM_USER_ID, name: 'System', username: '', department: 'Automated', isActive: true, isSystem: true }
  } else if (profile) {
    const dept = Array.isArray(profile.departments) ? profile.departments[0] : profile.departments
    actor = {
      id: row.user_id,
      name: profileDisplayName(profile),
      username: profile.username ?? '',
      department: dept?.name ?? '',
      isActive: profile.is_active !== false,
      isSystem: false,
    }
  } else {
    actor = { id: row.user_id, name: 'Removed account', username: '', department: '', isActive: false, isSystem: false }
  }

  const detail = row.detail && typeof row.detail === 'object' && !Array.isArray(row.detail) ? row.detail : {}
  return {
    id: row.id,
    action: row.action ?? '',
    entity: row.entity ?? '',
    entityId: row.entity_id ?? null,
    detail,
    ip: row.ip ?? '',
    createdAt: row.created_at ?? '',
    actor,
  }
}

// Short single-line summary for table rows without dumping raw JSON.
export function summarizeDetail(entry) {
  const d = entry?.detail ?? {}
  const parts = []
  const code = d.code ?? d.doc_code ?? d.req_code
  const title = d.title ?? d.file_name ?? d.fileName
  if (code && title) parts.push(`${code} · ${title}`)
  else if (title) parts.push(String(title))
  else if (code) parts.push(String(code))

  if (d.target_name || d.target_username) {
    parts.push([d.target_name, d.target_username && `(${d.target_username})`].filter(Boolean).join(' '))
  }
  // Only document status changes write from/to (010_audit_log_live.sql); show their labels,
  // and the raw value for anything without one.
  if (d.from && d.to) parts.push(`${DOC_STATUS[d.from] ?? d.from} → ${DOC_STATUS[d.to] ?? d.to}`)
  else if (d.status && !parts.length) parts.push(`Status: ${d.status}`)
  if (Array.isArray(d.to_departments) && d.to_departments.length) {
    parts.push(`To ${d.to_departments.length === 1 ? d.to_departments[0] : `${d.to_departments.length} departments`}`)
  } else if (d.to_department) {
    parts.push(`To ${d.to_department}`)
  }
  if (d.range) parts.push(String(d.range))
  if (d.reason) parts.push(`Reason: ${d.reason}`)

  if (parts.length > 0) return parts.join(' · ')
  if (entry?.entityId) return `${formatEntity(entry.entity)} ${entry.entityId}`
  return formatEntity(entry?.entity)
}

function formatDetailValue(key, value) {
  if (value === null || value === undefined || value === '') return '—'
  if (key === 'source' && value === 'client') return 'Web client (browser-reported)'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

export function detailEntries(detail) {
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)) return []
  return Object.entries(detail)
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([key, value]) => ({
      key,
      label: DETAIL_KEY_LABELS[key] ?? humanizeToken(key),
      value: formatDetailValue(key, value),
    }))
}

export function filterAuditEntries(entries, { query = '', userId = '', action = '', category = 'all', fromDate = '', toDate = '' } = {}) {
  const q = query.trim().toLowerCase()
  const { startIso, endIso } = dateBoundsManila(fromDate, toDate)
  const startMs = startIso ? Date.parse(startIso) : null
  const endMs = endIso ? Date.parse(endIso) : null

  return entries.filter((entry) => {
    if (userId && entry.actor.id !== userId) return false
    if (action && entry.action !== action) return false
    if (category && category !== 'all' && actionInfo(entry.action).category !== category) return false

    if (startMs !== null || endMs !== null) {
      const ts = Date.parse(entry.createdAt)
      if (Number.isNaN(ts)) return false
      if (startMs !== null && ts < startMs) return false
      if (endMs !== null && ts > endMs) return false
    }

    if (!q) return true
    const meta = actionInfo(entry.action)
    const haystack = [
      entry.actor.name,
      entry.actor.username,
      entry.actor.department,
      entry.action,
      meta.label,
      formatEntity(entry.entity),
      entry.entityId ?? '',
      summarizeDetail(entry),
      entry.ip,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}
