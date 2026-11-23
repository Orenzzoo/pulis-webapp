import { useMemo, useReducer } from 'react'
import { AdminStoreContext } from './context.js'
import { adminReducer } from './reducer.js'
import {
  DEPARTMENTS,
  DOC_TYPES,
  DOCUMENTS,
  PERSONNEL,
  PERSONNEL_ISSUES,
  REQUESTS,
  SHIFTS,
} from '../data/mockAdmin.js'

const initialState = {
  currentUser: 'Admin Staff',
  departments: DEPARTMENTS,
  docTypes: DOC_TYPES,
  requests: REQUESTS,
  documents: DOCUMENTS,
  personnel: PERSONNEL,
  shifts: SHIFTS,
  issues: PERSONNEL_ISSUES,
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
      addDocument(fields, file) {
        const document = {
          ...fields,
          id: nextId('DOC', state.documents),
          uploadedBy: state.currentUser,
          createdAt: new Date().toISOString(),
          file: file ? { name: file.name, size: file.size, url: URL.createObjectURL(file) } : null,
        }
        dispatch({ type: 'document/add', document })
        return document
      },

      saveShift: (change) => dispatch({ type: 'shift/save', ...change }),
    }),
    [state.requests, state.documents, state.currentUser],
  )

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <AdminStoreContext.Provider value={value}>{children}</AdminStoreContext.Provider>
}
