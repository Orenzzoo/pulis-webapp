import { useMemo, useReducer } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../utils/account.js'
import { canDecline, NEXT_STEP } from '../utils/documents.js'
import {
  ACCOUNT,
  DEPARTMENTS,
  DOC_TYPES,
  DOCUMENTS,
  PERSONNEL,
  PERSONNEL_ISSUES,
  REQUESTS,
  SHIFTS,
} from '../data/mockAdmin.js'
import { FORM_TEMPLATES } from '../data/formTemplates.js'

const initialState = {
  account: ACCOUNT,
  currentUser: displayName(ACCOUNT),
  departments: DEPARTMENTS,
  docTypes: DOC_TYPES,
  requests: REQUESTS,
  documents: DOCUMENTS,
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  formTemplates: FORM_TEMPLATES,
}

// Next sequential ID, keeping the digit width of existing IDs (DOC-552 -> DOC-553).
function nextId(prefix, items) {
  const nums = items.map((i) => i.id.split('-')[1] ?? '')
  const width = nums[0]?.length || 4
  const max = Math.max(0, ...nums.map((n) => Number(n) || 0))
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}

export default function AdminStoreProvider({ children }) {
  const [state, dispatch] = useReducer(adminReducer, initialState)

  const actions = useMemo(
    () => ({
      createRequest(fields) {
        const now = new Date().toISOString()
        const request = {
          ...fields,
          id: nextId('REQ', state.requests),
          status: 'pending',
          documentId: null,
          releasedPhysically: false,
          declineReason: '',
          createdAt: now,
          history: [{ at: now, by: state.currentUser, action: 'Logged request' }],
        }
        dispatch({ type: 'request/create', request })
        return request
      },
      startRequest: (id) => dispatch({ type: 'request/start', id }),
      releaseRequest: (id, documentId = null) => dispatch({ type: 'request/release', id, documentId }),
      declineRequest: (id, reason) => dispatch({ type: 'request/decline', id, reason }),

      // Mock upload: the file lives in memory as an object URL until reload.
      // New uploads start in review; `status` lets the request release flow file one as released.
      addDocument(fields, file, { status = 'in_review', note = 'Uploaded' } = {}) {
        const now = new Date().toISOString()
        const document = {
          department: state.account.department,
          refNo: '',
          notes: '',
          declineReason: '',
          ...fields,
          id: nextId('DOC', state.documents),
          status,
          uploadedBy: state.currentUser,
          createdAt: now,
          updatedAt: now,
          file: file ? { name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) } : null,
          history: [{ at: now, by: state.currentUser, action: note }],
        }
        dispatch({ type: 'document/add', document })
        return document
      },
      advanceDocument(id) {
        const doc = state.documents.find((d) => d.id === id)
        const step = doc && NEXT_STEP[doc.status]
        if (step) dispatch({ type: 'document/status', id, status: step.to, note: step.note })
      },
      declineDocument(id, reason) {
        const doc = state.documents.find((d) => d.id === id)
        if (doc && canDecline(doc)) dispatch({ type: 'document/status', id, status: 'declined', reason, note: `Declined: ${reason}` })
      },

      saveShift: (change) => dispatch({ type: 'shift/save', ...change }),

      // Mock: there is no backend yet, so password changes are not stored anywhere.
      updateAccount: (fields) => dispatch({ type: 'account/update', fields }),
    }),
    [state.requests, state.documents, state.currentUser, state.account.department],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
