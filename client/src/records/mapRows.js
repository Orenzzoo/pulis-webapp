// Turns Supabase rows into the shapes every page already reads (the same as the mock data in
// mockRecords.js), so pages don't know which store they're on.

const pad = (n) => String(n).padStart(4, '0')
export const docCode = (no) => `DOC-${pad(no)}`
export const reqCode = (no) => `REQ-${pad(no)}`

// "PSSg Admin Staff", like displayName() for the signed-in account.
export function personName(p) {
  return p ? [p.rank, p.first_name, p.last_name].filter(Boolean).join(' ') : ''
}

// Requests are due on a date; the forms treat a due date as 5 PM that day (dateInputToIso).
export function dueFromDate(date) {
  if (!date) return null
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d, 17).toISOString()
}

export function dateFromDue(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function pad2(n) {
  return String(n).padStart(2, '0')
}

// History rows for every record, oldest first, keyed "document:<uuid>" / "document_request:<uuid>".
export function groupHistory(rows) {
  const map = new Map()
  for (const r of rows) {
    const key = `${r.entity_type}:${r.entity_id}`
    if (!map.has(key)) map.set(key, [])
    map.get(key).push({ at: r.created_at, by: r.actor_name, action: r.action })
  }
  for (const list of map.values()) list.sort((a, b) => new Date(a.at) - new Date(b.at))
  return map
}

function fileOf(path, name, type, size, urls) {
  if (!path) return null
  return { name: name || path.split('/').at(-1), size: size ?? 0, type: type ?? '', url: urls.get(path) ?? '', path }
}

// One-to-one embeds come back as an object on newer PostgREST and as a one-item list on older.
const one = (v) => (Array.isArray(v) ? v[0] ?? null : v ?? null)

export function mapDocument(row, history, urls) {
  const route = one(row.route)
  return {
    id: docCode(row.doc_no),
    dbId: row.id,
    type: row.type,
    title: row.title,
    refNo: row.ref_no ?? '',
    notes: row.notes ?? '',
    department: one(row.department)?.name ?? '',
    uploadedBy: personName(one(row.uploader)),
    status: row.status,
    declineReason: row.decline_reason ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    route: route
      ? {
          round: route.round,
          stops: [...(route.stops ?? [])]
            .sort((a, b) => a.position - b.position)
            .map((s) => ({
              dept: one(s.department)?.name ?? '',
              state: s.state,
              by: personName(one(s.actor)),
              at: s.acted_at ?? '',
              note: s.note ?? '',
            })),
        }
      : null,
    // Memos and orders the Chief issued; empty for everything else.
    recipients: (row.recipients ?? [])
      .map((r) => ({ dept: one(r.department)?.name ?? '', acknowledgedAt: r.acknowledged_at ?? '', acknowledgedBy: personName(one(r.acknowledger)) }))
      .sort((a, b) => a.dept.localeCompare(b.dept)),
    file: fileOf(row.file_path, row.file_name, row.mime, row.size_bytes, urls),
    // The unsigned copy kept when the Chief signs; its own name and size aren't stored.
    originalFile: row.original_file_path ? fileOf(row.original_file_path, '', 'application/pdf', null, urls) : null,
    history: history.get(`document:${row.id}`) ?? [],
  }
}

// `docCodes` maps a document's uuid to its DOC- code, for requests released with a document.
export function mapRequest(row, history, docCodes) {
  return {
    id: reqCode(row.req_no),
    dbId: row.id,
    title: row.item_requested,
    department: one(row.department)?.name ?? '',
    to: one(row.to_department)?.name ?? 'Admin Dept',
    requester: row.requester_name,
    purpose: row.purpose ?? '',
    due: dueFromDate(row.due_date),
    urgent: row.is_urgent,
    status: row.status,
    documentId: row.released_document_id ? docCodes.get(row.released_document_id) ?? null : null,
    releasedPhysically: row.released_physically,
    declineReason: row.decline_reason ?? '',
    createdAt: row.created_at,
    history: history.get(`document_request:${row.id}`) ?? [],
  }
}

// Server and storage errors in words staff can act on.
export function friendlyError(message = '') {
  if (/failed to fetch|network/i.test(message)) return "Couldn't reach the server. Check the connection and try again."
  if (/mime|content type/i.test(message)) return 'This file type is not allowed. Use PDF, JPG, PNG or DOCX.'
  if (/exceeded|too large|payload/i.test(message)) return 'The file is larger than 25 MB.'
  if (/row-level security|permission denied/i.test(message)) return "Your account isn't allowed to do that."
  if (/jwt|not authenticated/i.test(message)) return 'Sign in again to continue.'
  return message || 'Something went wrong. Try again.'
}

// Storage keys: keep letters, digits, dots and dashes so any file name uploads.
export function safeFileName(name) {
  return name.replace(/[^\w.-]+/g, '_').replace(/_+/g, '_') || 'file'
}
