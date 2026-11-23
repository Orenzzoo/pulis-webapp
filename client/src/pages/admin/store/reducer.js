// Pure state updates for the admin store. When the API exists, the provider will call it
// first and dispatch the server's response through these same actions.
import { displayName } from '../utils/account.js'

const OPEN = ['pending', 'in_progress']

function addHistory(request, action, by) {
  return { ...request, history: [...request.history, { at: new Date().toISOString(), by, action }] }
}

function updateRequest(state, id, fn) {
  return { ...state, requests: state.requests.map((r) => (r.id === id ? fn(r) : r)) }
}

function updateDocument(state, id, fn) {
  return { ...state, documents: state.documents.map((d) => (d.id === id ? fn(d) : d)) }
}

export function adminReducer(state, action) {
  const by = state.currentUser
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

    // Moves a document along the review flow. Validity of the move is checked by the caller
    // against NEXT_STEP / canDecline in utils/documents.js.
    case 'document/status':
      return updateDocument(state, action.id, (d) => {
        const updated = addHistory({ ...d, status: action.status, declineReason: action.reason ?? d.declineReason }, action.note, by)
        return { ...updated, updatedAt: updated.history.at(-1).at }
      })

    case 'shift/save': {
      const { shiftId, start, end, assign } = action
      return {
        ...state,
        shifts: state.shifts.map((s) => (s.id === shiftId ? { ...s, start, end } : s)),
        personnel: state.personnel.map((p) => (p.id in assign ? { ...p, shiftId: assign[p.id] } : p)),
      }
    }

    case 'account/update': {
      const account = { ...state.account, ...action.fields }
      return { ...state, account, currentUser: displayName(account) }
    }

    default:
      return state
  }
}
