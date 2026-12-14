import { useEffect, useMemo, useReducer, useRef } from 'react'
import { RecordsContext } from './context.js'
import { recordsReducer } from './reducer.js'
import { CHAT_PARTIES, DEPARTMENTS, DOC_TYPES } from './constants.js'
import { DOCUMENTS, REQUESTS } from './mockRecords.js'
import { displayName } from '../utils/account.js'
import { canDecline, NEXT_STEP } from '../utils/documents.js'
import { issueNote, needsAcknowledging } from '../utils/issuances.js'
import { CHIEF_STOP, isWaitingFor, makeRoute, stopLabel } from '../utils/routes.js'
import { useSession } from '../session/useSession.js'

const initialState = {
  departments: DEPARTMENTS,
  // Who can be messaged: every department plus the Chief's office.
  chatParties: CHAT_PARTIES,
  docTypes: DOC_TYPES,
  requests: REQUESTS,
  documents: DOCUMENTS,
}

// Next sequential ID, keeping the digit width of existing IDs (DOC-552 -> DOC-553).
function nextId(prefix, items) {
  const nums = items.map((i) => i.id.split('-')[1] ?? '')
  const width = nums[0]?.length || 4
  const max = Math.max(0, ...nums.map((n) => Number(n) || 0))
  return `${prefix}-${String(max + 1).padStart(width, '0')}`
}

// Documents and requests live above every role's pages, so what a department uploads or
// requests shows up on the Admin side in the same browser tab (until reload).
export default function MockRecordsProvider({ children }) {
  const [state, rawDispatch] = useReducer(recordsReducer, initialState)
  const { account } = useSession()
  const currentUser = account ? displayName(account) : ''
  const department = account?.department ?? ''

  const latestRef = useRef({ requests: state.requests, documents: state.documents })
  useEffect(() => {
    latestRef.current = { requests: state.requests, documents: state.documents }
  }, [state.requests, state.documents])

  const actions = useMemo(() => {
    // Every change is stamped with who made it (history entries, uploads).
    const dispatch = (action) => rawDispatch({ ...action, by: currentUser })
    const api = {
      // Any department asks another (`fields.to`, default the Admin Dept). Admin also logs
      // walk-in requests to Admin on another department's behalf (`fields.department`).
      createRequest(fields, { note = 'Sent request' } = {}) {
        const now = new Date().toISOString()
        const request = {
          purpose: '',
          department,
          to: 'Admin Dept',
          ...fields,
          id: nextId('REQ', latestRef.current.requests),
          status: 'pending',
          documentId: null,
          releasedPhysically: false,
          declineReason: '',
          createdAt: now,
          history: [{ at: now, by: currentUser, action: note }],
        }
        latestRef.current = { ...latestRef.current, requests: [request, ...latestRef.current.requests] }
        dispatch({ type: 'request/create', request })
        return request
      },
      startRequest: (id) => dispatch({ type: 'request/start', id }),
      releaseRequest: (id, documentId = null) => dispatch({ type: 'request/release', id, documentId }),
      declineRequest: (id, reason) => dispatch({ type: 'request/decline', id, reason }),
      // The asked department uploads the file and releases the request with it.
      releaseWithFile(id, fields, file) {
        const doc = api.addDocument(fields, file, { status: 'released', note: `Uploaded and released for ${id}` })
        dispatch({ type: 'request/release', id, documentId: doc.id })
      },

      // Mock upload: the file lives in memory as an object URL until reload.
      // New uploads start in review; `status` lets the request release flow file one as released.
      // `fields.path` (department names in order) sends it along a path instead of Admin review.
      addDocument({ path = [], ...fields }, file, { status = 'in_review', note = 'Uploaded' } = {}) {
        const now = new Date().toISOString()
        const routed = path.length > 0
        if (routed) note = `Sent along a path: ${path.map(stopLabel).join(' → ')}`
        const document = {
          department,
          refNo: '',
          notes: '',
          declineReason: '',
          ...fields,
          id: nextId('DOC', latestRef.current.documents),
          status: routed ? 'on_route' : status,
          route: routed ? makeRoute(path) : null,
          uploadedBy: currentUser,
          createdAt: now,
          updatedAt: now,
          file: file ? { name: file.name, size: file.size, type: file.type, url: URL.createObjectURL(file) } : null,
          history: [{ at: now, by: currentUser, action: note }],
        }
        latestRef.current = { ...latestRef.current, documents: [document, ...latestRef.current.documents] }
        dispatch({ type: 'document/add', document })
        return document
      },
      // The Chief issues a memo or order straight to departments (`to`: names), already released.
      issueDocument(fields, file, to) {
        if (department !== CHIEF_STOP) return null
        const recipients = to.map((dept) => ({ dept, acknowledgedAt: '', acknowledgedBy: '' }))
        return api.addDocument({ ...fields, recipients }, file, { status: 'released', note: issueNote(to, DEPARTMENTS) })
      },
      acknowledgeDocument(id) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc && needsAcknowledging(doc, department)) dispatch({ type: 'document/acknowledge', id, dept: department })
      },
      advanceDocument(id) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        const step = doc && NEXT_STEP[doc.status]
        if (step) dispatch({ type: 'document/status', id, status: step.to, note: step.note })
      },
      // Path steps. Only the department at the current stop approves or returns; only the
      // sender's department resends or marks it printed. The API must check the same.
      approveStop(id) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc && isWaitingFor(doc, department)) dispatch({ type: 'route/approve', id, dept: department, at: new Date().toISOString() })
      },
      // The Chief's approval: same as approveStop, plus the PDF with the signature stamped on it
      // (SignOffDialog makes it; null when the document has no PDF).
      signOff(id, signedFile) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (department !== CHIEF_STOP || !doc || !isWaitingFor(doc, department)) return
        const file = signedFile
          ? { name: signedFile.name, size: signedFile.size, type: signedFile.type, url: URL.createObjectURL(signedFile) }
          : null
        dispatch({ type: 'route/approve', id, dept: department, file, at: new Date().toISOString() })
      },
      returnDocument(id, reason) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc && isWaitingFor(doc, department)) dispatch({ type: 'route/return', id, dept: department, reason, at: new Date().toISOString() })
      },
      resendDocument(id) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc?.department === department) dispatch({ type: 'route/resend', id, at: new Date().toISOString() })
      },
      markPrinted(id) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc?.department === department) dispatch({ type: 'route/printed', id, at: new Date().toISOString() })
      },
      declineDocument(id, reason) {
        const doc = latestRef.current.documents.find((d) => d.id === id)
        if (doc && canDecline(doc)) dispatch({ type: 'document/status', id, status: 'declined', reason, note: `Declined: ${reason}` })
      },
    }
    return api
  }, [currentUser, department])

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions])
  return <RecordsContext.Provider value={value}>{children}</RecordsContext.Provider>
}
