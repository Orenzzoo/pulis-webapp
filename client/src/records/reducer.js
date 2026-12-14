import { approveStop, markPrinted, resend, returnToSender } from '../utils/routes.js'

// Pure state updates for documents and requests, shared by every role. When the API exists,
// the provider calls it first and dispatches the server's response through these actions.

const OPEN = ['pending', 'in_progress']

function addHistory(item, action, by) {
  return { ...item, history: [...item.history, { at: new Date().toISOString(), by, action }] }
}

function updateRequest(state, id, fn) {
  return { ...state, requests: state.requests.map((r) => (r.id === id ? fn(r) : r)) }
}

function updateDocument(state, id, fn) {
  return { ...state, documents: state.documents.map((d) => (d.id === id ? fn(d) : d)) }
}

export function recordsReducer(state, action) {
  const by = action.by // set by the provider from the signed-in account
  switch (action.type) {
    case 'request/create':
      return { ...state, requests: [action.request, ...state.requests] }

    case 'request/start':
      return updateRequest(state, action.id, (r) =>
        r.status === 'pending' ? addHistory({ ...r, status: 'in_progress' }, 'Started preparing', by) : r,
      )

    case 'request/release':
      return updateRequest(state, action.id, (r) => {
        if (!OPEN.includes(r.status)) return r
        const note = action.documentId ? `Released with ${action.documentId}` : 'Released physically'
        return addHistory(
          { ...r, status: 'released', documentId: action.documentId, releasedPhysically: !action.documentId },
          note,
          by,
        )
      })

    case 'request/decline':
      return updateRequest(state, action.id, (r) =>
        OPEN.includes(r.status)
          ? addHistory({ ...r, status: 'declined', declineReason: action.reason }, `Declined: ${action.reason}`, by)
          : r,
      )

    case 'document/add':
      return { ...state, documents: [action.document, ...state.documents] }

    // A department acknowledges a memo or order the Chief issued to it.
    case 'document/acknowledge':
      return updateDocument(state, action.id, (d) => {
        const at = new Date().toISOString()
        const recipients = d.recipients.map((r) => (r.dept === action.dept && !r.acknowledgedAt ? { ...r, acknowledgedAt: at, acknowledgedBy: by } : r))
        return { ...addHistory({ ...d, recipients }, `Acknowledged by ${action.dept}`, by), updatedAt: at }
      })

    // Moves a document along the review flow. Validity of the move is checked by the caller
    // against NEXT_STEP / canDecline in utils/documents.js.
    case 'document/status':
      return updateDocument(state, action.id, (d) => {
        const updated = addHistory({ ...d, status: action.status, declineReason: action.reason ?? d.declineReason }, action.note, by)
        return { ...updated, updatedAt: updated.history.at(-1).at }
      })

    // A step on a document's path. Who may do it is checked by the provider (and later the API);
    // the route helpers ignore a step that doesn't fit the document's current state.
    // The Chief's sign-off may come with a signed PDF: it replaces the file, the unsigned one is kept.
    case 'route/approve':
      return updateDocument(state, action.id, (d) => {
        const next = approveStop(d, action.dept, by, action.at)
        if (next === d || !action.file) return next
        return { ...next, file: action.file, originalFile: d.file }
      })
    case 'route/return':
      return updateDocument(state, action.id, (d) => returnToSender(d, action.dept, by, action.at, action.reason))
    case 'route/resend':
      return updateDocument(state, action.id, (d) => resend(d, by, action.at))
    case 'route/printed':
      return updateDocument(state, action.id, (d) => markPrinted(d, by, action.at))

    default:
      return state
  }
}
