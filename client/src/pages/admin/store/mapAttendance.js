// Pure row mappers between Supabase daily_status / personnel_issues and the Admin store shape.
import { addDays, dayKey } from '../utils/attendance.js'

const one = (v) => (Array.isArray(v) ? v[0] ?? null : v ?? null)

const DB_TO_UI_STATUS = {
  on_duty: 'on-duty',
  absent: 'absent',
  awol: 'awol',
  on_leave: 'on-leave',
  off_duty: 'off-duty',
}

const UI_TO_DB_STATUS = Object.fromEntries(Object.entries(DB_TO_UI_STATUS).map(([db, ui]) => [ui, db]))

const ISSUE_TYPE_LABEL = {
  awol: 'AWOL',
  leave: 'Leave',
  incident: 'Incident',
  violation: 'Admin',
  other: 'Admin',
}

const SHORT_DATE = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
})

export function toDbStatus(status) {
  return UI_TO_DB_STATUS[status] ?? status
}

export function toUiStatus(status) {
  return DB_TO_UI_STATUS[status] ?? status
}

export function issueCode(issueNo) {
  return `ISS-${String(issueNo ?? 0).padStart(3, '0')}`
}

function profileName(profile) {
  const row = one(profile)
  if (!row) return ''
  return [row.rank, row.first_name, row.last_name].filter(Boolean).join(' ').trim()
}

export function formatFiledLabel(iso, todayKey = dayKey()) {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  const filedDay = dayKey(parsed)
  if (filedDay === todayKey) return 'Today'
  if (filedDay === addDays(todayKey, -1)) return 'Yesterday'
  return SHORT_DATE.format(parsed)
}

export function mapAttendanceRows(rows, personnel) {
  const uuidToDisplayId = new Map((personnel ?? []).map((p) => [p.dbId, p.id]))
  const out = {}

  for (const row of rows ?? []) {
    if (!row?.date || !row?.personnel_id) continue
    const personId = uuidToDisplayId.get(row.personnel_id)
    if (!personId) continue
    if (!out[row.date]) out[row.date] = {}
    out[row.date][personId] = {
      status: toUiStatus(row.status),
      note: row.note ?? '',
      markedBy: row.marked_by_name || profileName(row.marker) || 'Admin Staff',
      markedAt: row.marked_at,
    }
  }

  return out
}

export function mapPersonnelIssues(rows, todayKey = dayKey()) {
  return (rows ?? [])
    .filter((row) => row && row.status === 'open')
    .sort((a, b) => new Date(b.filed_at) - new Date(a.filed_at))
    .map((row) => ({
      id: row.issue_no != null ? issueCode(row.issue_no) : row.id,
      dbId: row.id,
      title: row.title ?? '',
      type: ISSUE_TYPE_LABEL[row.type] ?? 'Admin',
      filed: formatFiledLabel(row.filed_at, todayKey),
    }))
}
