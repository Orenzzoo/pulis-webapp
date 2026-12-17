// Document review flow: in review -> validating -> approved or declined -> released.
export const DOC_STATUS = {
  in_review: 'In review',
  validating: 'Validating',
  approved: 'Approved',
  declined: 'Declined',
  released: 'Released',
  // documents sent along a path (utils/routes.js)
  on_route: 'On route',
  returned: 'Returned',
  ready: 'Ready to print',
  printed: 'Printed',
}

export const DOC_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in_review', label: 'In review' },
  { id: 'validating', label: 'Validating' },
  { id: 'approved', label: 'Approved' },
  { id: 'released', label: 'Released' },
  { id: 'declined', label: 'Declined' },
  { id: 'on_path', label: 'On a path' },
]

// Statuses a document can only reach by being sent along a path (utils/routes.js).
const ON_PATH = new Set(['on_route', 'returned', 'ready', 'printed'])

// Whether a document belongs under a status tab. "On a path" gathers every routed status.
export function inDocTab(doc, tab) {
  if (tab === 'all') return true
  if (tab === 'on_path') return ON_PATH.has(doc.status)
  return doc.status === tab
}

// The one forward action each status allows. Declining is separate (see canDecline).
export const NEXT_STEP = {
  in_review: { to: 'validating', label: 'Start validation', note: 'Started validation' },
  validating: { to: 'approved', label: 'Approve', note: 'Approved' },
  approved: { to: 'released', label: 'Release', note: 'Released' },
}

export function canDecline(doc) {
  return doc.status === 'in_review' || doc.status === 'validating'
}

const ORDER = ['in_review', 'validating', 'approved', 'released']

// Four steps for the tracker; the third shows "Declined" when the document was declined.
export function docSteps(doc) {
  const declined = doc.status === 'declined'
  const reached = declined ? 2 : ORDER.indexOf(doc.status)
  const settled = doc.status === 'approved' || doc.status === 'released'
  const labels = ['In review', 'Validating', declined ? 'Declined' : 'Approved', 'Released']
  return labels.map((label, i) => {
    let state = 'todo'
    if (i < reached || (i === reached && settled)) state = 'done'
    else if (i === reached) state = declined ? 'failed' : 'current'
    return { label, state }
  })
}

export function matchesDocSearch(doc, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [doc.id, doc.title, doc.refNo, doc.department, doc.uploadedBy]
    .some((field) => field?.toLowerCase().includes(q))
}

export function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function documentPreviewKind(file) {
  if (!file?.url?.startsWith('blob:')) return null
  if (file.type === 'application/pdf' && navigator.pdfViewerEnabled !== false) return 'pdf'
  if (file.type === 'image/jpeg' || file.type === 'image/png') return 'image'
  return null
}

// File rules for every upload (documents and message attachments). Matches the Tech Design.
export const UPLOAD_MAX_BYTES = 25 * 1024 * 1024
export const UPLOAD_ACCEPT = '.pdf,.jpg,.jpeg,.png,.docx'
