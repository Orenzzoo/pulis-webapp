import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { RecordsContext } from './context.js'
import { CHAT_PARTIES, DEPARTMENTS, DOC_TYPES } from './constants.js'
import { call, loadRecords, uploadFile, watchRecords } from './liveApi.js'
import { dateFromDue } from './mapRows.js'
import { useSession } from '../session/useSession.js'
import '../styles/records.css'

const EMPTY = { userId: null, documents: [], requests: [] }
const RELOAD_MS = 45 * 60 * 1000 // before the hour-long file links run out

// Documents and requests from Supabase, with the same actions as the mock store. Actions take
// the DOC-/REQ- codes pages use and look up the database id. Uploads and new requests throw so
// their form can show the error; the other actions show it in a notice at the bottom.
export default function LiveRecordsProvider({ children }) {
  const { account } = useSession()
  const userId = account?.id ?? null
  const departmentId = account?.departmentId ?? null
  const [data, setData] = useState(EMPTY)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState({ userId: null, text: '' })
  const latest = useRef(EMPTY)
  const activeUserRef = useRef(userId)
  const showNotice = useCallback((text) => setNotice({ userId, text }), [userId])

  useEffect(() => {
    activeUserRef.current = userId
    if (!userId) latest.current = EMPTY
  }, [userId])

  const refresh = useCallback(async () => {
    if (!userId) return EMPTY
    const loaded = await loadRecords()
    if (activeUserRef.current !== userId) return EMPTY
    const next = { userId, ...loaded }
    latest.current = next
    setData(next)
    return next
  }, [userId])

  useEffect(() => {
    if (!userId) return undefined
    let alive = true
    let timer = null
    const load = () => {
      if (!alive) return
      setLoading(true)
      refresh()
        .catch((err) => {
          if (alive) showNotice(err?.message || "Couldn't load records.")
        })
        .finally(() => {
          if (alive) setLoading(false)
        })
    }
    // Several history rows arrive together for one action; reload once.
    const soon = () => {
      clearTimeout(timer)
      timer = setTimeout(load, 300)
    }
    load()
    const stop = watchRecords(soon)
    const reload = setInterval(load, RELOAD_MS)
    return () => {
      alive = false
      stop()
      clearTimeout(timer)
      clearInterval(reload)
    }
  }, [userId, refresh, showNotice])

  const actions = useMemo(() => {
    const docId = (code) => {
      const id = latest.current.documents.find((d) => d.id === code)?.dbId
      if (!id) throw new Error('Document not found. Reload and try again.')
      return id
    }
    const reqId = (code) => {
      const id = latest.current.requests.find((r) => r.id === code)?.dbId
      if (!id) throw new Error('Request not found. Reload and try again.')
      return id
    }

    // Button actions: report a failure in the notice instead of throwing.
    async function run(fn, getArgs) {
      try {
        await call(fn, typeof getArgs === 'function' ? getArgs() : getArgs)
        await refresh()
      } catch (err) {
        showNotice(err?.message || 'Action failed. Try again.')
      }
    }

    return {
      // `fields.to` is the department asked (default the Admin Dept).
      async createRequest(fields, { note = 'Sent request' } = {}) {
        const id = await call('create_request', {
          p_department: fields.department ?? '',
          p_requester: fields.requester ?? '',
          p_title: fields.title,
          p_purpose: fields.purpose ?? '',
          p_due: fields.due ? dateFromDue(fields.due) : null,
          p_urgent: Boolean(fields.urgent),
          p_note: note,
          p_to: fields.to ?? null,
        })
        const next = await refresh()
        return next.requests.find((r) => r.dbId === id)
      },
      // Upload a file and release the request with it, in one step. Throws so the form can say why.
      async releaseWithFile(id, fields, file) {
        const targetId = reqId(id)
        const filePath = await uploadFile(departmentId, file)
        await call('release_request_with_file', {
          p_id: targetId,
          p_type: fields.type,
          p_title: fields.title,
          p_ref_no: fields.refNo ?? '',
          p_file_path: filePath,
          p_file_name: file.name,
          p_mime: file.type,
          p_size: file.size,
        })
        await refresh()
      },
      startRequest: (id) => run('start_request', () => ({ p_id: reqId(id) })),
      releaseRequest: (id, documentId = null) =>
        run('release_request', () => ({ p_id: reqId(id), p_document_id: documentId ? docId(documentId) : null })),
      declineRequest: (id, reason) => run('decline_request', () => ({ p_id: reqId(id), p_reason: reason })),

      // `fields.path` (department names in order) sends it along a path instead of Admin review.
      async addDocument({ path = [], ...fields }, file, { status = 'in_review', note = null } = {}) {
        const filePath = await uploadFile(departmentId, file)
        const id = await call('create_document', {
          p_type: fields.type,
          p_title: fields.title,
          p_ref_no: fields.refNo ?? '',
          p_notes: fields.notes ?? '',
          p_file_path: filePath,
          p_file_name: file.name,
          p_mime: file.type,
          p_size: file.size,
          p_path: path,
          p_status: status,
          p_note: note,
        })
        const next = await refresh()
        return next.documents.find((d) => d.dbId === id)
      },
      advanceDocument: (id) => run('advance_document', () => ({ p_id: docId(id) })),
      declineDocument: (id, reason) => run('decline_document', () => ({ p_id: docId(id), p_reason: reason })),

      approveStop: (id) => run('approve_stop', () => ({ p_id: docId(id) })),
      // The Chief's sign-off, with the signature-stamped PDF when the document is a PDF.
      // Throws on failure so SignOffDialog stays open and shows the error.
      async signOff(id, signedFile) {
        const targetId = docId(id)
        const signed = signedFile ? await uploadFile(departmentId, signedFile) : null
        await call('approve_stop', {
          p_id: targetId,
          p_signed_path: signed,
          p_signed_name: signedFile?.name ?? null,
          p_signed_size: signedFile?.size ?? null,
        })
        await refresh().catch((err) => showNotice(err?.message || "Couldn't refresh records."))
      },
      returnDocument: (id, reason) => run('return_document', () => ({ p_id: docId(id), p_reason: reason })),
      resendDocument: (id) => run('resend_document', () => ({ p_id: docId(id) })),
      markPrinted: (id) => run('mark_printed', () => ({ p_id: docId(id) })),

      // The Chief issues a memo or order to departments (`to`: names); it goes out released.
      async issueDocument(fields, file, to) {
        const filePath = await uploadFile(departmentId, file)
        const id = await call('issue_document', {
          p_type: fields.type,
          p_title: fields.title,
          p_ref_no: fields.refNo ?? '',
          p_notes: fields.notes ?? '',
          p_file_path: filePath,
          p_file_name: file.name,
          p_mime: file.type,
          p_size: file.size,
          p_to: to,
        })
        const next = await refresh()
        return next.documents.find((d) => d.dbId === id)
      },
      acknowledgeDocument: (id) => run('acknowledge_document', () => ({ p_id: docId(id) })),
    }
  }, [refresh, departmentId, showNotice])

  // After sign-out (or before the first load) show nothing from the previous account.
  const shown = data.userId === userId ? data : EMPTY
  const visibleNotice = userId && notice.userId === userId ? notice.text : ''
  const value = useMemo(
    () => ({
      departments: DEPARTMENTS,
      chatParties: CHAT_PARTIES,
      docTypes: DOC_TYPES,
      documents: shown.documents,
      requests: shown.requests,
      recordsLoading: loading,
      ...actions,
    }),
    [shown, loading, actions],
  )

  return (
    <RecordsContext.Provider value={value}>
      {children}
      {visibleNotice && (
        <div className="records-notice" role="alert">
          <span>{visibleNotice}</span>
          <button type="button" onClick={() => setNotice({ userId: null, text: '' })} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
    </RecordsContext.Provider>
  )
}
