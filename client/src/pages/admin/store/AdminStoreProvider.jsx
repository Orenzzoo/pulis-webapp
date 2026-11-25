import { useMemo, useReducer } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import { displayName } from '../../../utils/account.js'
import { useSession } from '../../../session/useSession.js'
import { canDecline, NEXT_STEP } from '../utils/documents.js'
import {
  DEPARTMENTS,
  DOC_TYPES,
  DOCUMENTS,
  PERSONNEL,
  PERSONNEL_ISSUES,
  REQUESTS,
  SHIFTS,
} from '../data/mockAdmin.js'
import { FORM_CATEGORIES, FORM_TEMPLATES } from '../data/formTemplates.js'

const initialState = {
  departments: DEPARTMENTS,
  docTypes: DOC_TYPES,
  requests: REQUESTS,
  documents: DOCUMENTS,
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
  formTemplates: FORM_TEMPLATES,
  formCategories: FORM_CATEGORIES,
}

// Next sequential ID, keeping the digit width of existing IDs (DOC-552 -> DOC-553).
function nextId(prefix, items) {
  const nums = items.map((i) => i.id.split('-')[1] ?? '')
  const width = nums[0]?.length || 4
  const max = Math.max(0, ...nums.map((n) => Number(n) || 0))
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}

export default function AdminStoreProvider({ children }) {
  const [state, rawDispatch] = useReducer(adminReducer, initialState)
  const { account } = useSession()
  const currentUser = displayName(account)
  const department = account.department

  const actions = useMemo(() => {
    // Every change is stamped with who made it (history entries, uploads).
    const dispatch = (action) => rawDispatch({ ...action, by: currentUser })
    return {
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
          history: [{ at: now, by: currentUser, action: 'Logged request' }],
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
          department,
          refNo: '',
          notes: '',
          declineReason: '',
          ...fields,
          id: nextId('DOC', state.documents),
          status,
          uploadedBy: currentUser,
          createdAt: now,
          updatedAt: now,
          file: file ? { name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) } : null,
          history: [{ at: now, by: currentUser, action: note }],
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
    }
  }, [state.requests, state.documents, currentUser, department])

  const value = useMemo(() => ({ ...state, currentUser, department, ...actions }), [state, currentUser, department, actions])
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
