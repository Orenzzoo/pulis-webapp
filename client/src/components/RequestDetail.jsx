import { useState } from 'react'
import { Download, FileText, X } from 'lucide-react'
import { logAuditEvent } from '../lib/audit.js'
import { fmtDue, fmtWhen, isOverdue } from '../utils/date.js'
import { UPLOAD_ACCEPT, UPLOAD_MAX_BYTES } from '../utils/documents.js'
import { isOpen, REQUEST_STATUS } from '../utils/requests.js'

const ALLOWED_EXTS = UPLOAD_ACCEPT.split(',')

// Release form: attach an existing document, upload a new one, or mark released physically.
function ReleaseForm({ request, documents, docTypes, onRelease, onUpload, onCancel }) {
  const [sending, setSending] = useState(false)
  const [mode, setMode] = useState('existing')
  const [docId, setDocId] = useState('')
  const [file, setFile] = useState(null)
  const [type, setType] = useState('personnel_record')
  const [refNo, setRefNo] = useState('')
  const [physical, setPhysical] = useState(false)
  const [error, setError] = useState('')

  async function submit() {
    if (sending) return
    if (mode === 'existing') {
      if (!docId) return setError('Choose the document to release.')
      setSending(true)
      try {
        await onRelease(docId)
      } finally {
        setSending(false)
      }
      return
    }
    if (mode === 'upload') {
      if (!file) return setError('Choose a file to upload.')
      if (!ALLOWED_EXTS.some((ext) => file.name.toLowerCase().endsWith(ext))) {
        return setError('File must be a PDF, JPG, PNG or Word file.')
      }
      if (file.size === 0) return setError('The selected file is empty.')
      if (file.size > UPLOAD_MAX_BYTES) return setError('File is larger than 25 MB.')
      setError('')
      setSending(true)
      try {
        await onUpload({ type, title: request.title, refNo: refNo.trim() }, file)
      } catch (err) {
        setError(err?.message || "Couldn't upload the file. Try again.")
        setSending(false)
      }
      return
    }
    if (!physical) return setError('Tick the box to confirm the paper copy was handed over.')
    setSending(true)
    try {
      await onRelease(null)
    } finally {
      setSending(false)
    }
  }

  const pick = (m) => () => {
    setMode(m)
    setError('')
  }

  return (
    <div className="release">
      <div className="release__modes" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'existing'} onClick={pick('existing')}>From PULIS</button>
        <button type="button" role="tab" aria-selected={mode === 'upload'} onClick={pick('upload')}>Upload file</button>
        <button type="button" role="tab" aria-selected={mode === 'physical'} onClick={pick('physical')}>Paper copy</button>
      </div>

      {mode === 'existing' && (
        <label>
          Document (approved or released{documents.length ? '' : ', none yet'})
          <select value={docId} onChange={(e) => setDocId(e.target.value)}>
            <option value="">Select a document…</option>
            {documents.filter((d) => d.status === 'approved' || d.status === 'released').map((d) => (
              <option key={d.id} value={d.id}>{d.refNo || d.id} — {d.title}</option>
            ))}
          </select>
        </label>
      )}

      {mode === 'upload' && (
        <>
          <label>
            File (PDF, image or Word, up to 25 MB)
            <input type="file" accept={UPLOAD_ACCEPT} onChange={(e) => { setFile(e.target.files[0] ?? null); setError('') }} />
          </label>
          <div className="form__row">
            <label>
              Type
              <select value={type} onChange={(e) => setType(e.target.value)}>
                {docTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </label>
            <label>
              Reference no.
              <input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="Optional" />
            </label>
          </div>
        </>
      )}

      {mode === 'physical' && (
        <label className="form__check">
          <input type="checkbox" checked={physical} onChange={(e) => setPhysical(e.target.checked)} />
          The paper copy was handed to {request.requester}
        </label>
      )}

      {error && <p className="form__error">{error}</p>}
      <div className="detail__actions">
        <button type="button" className="btn btn--ghost" disabled={sending} onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn--primary" onClick={submit} disabled={sending}>
          {sending ? (mode === 'upload' ? 'Uploading…' : 'Releasing…') : 'Release'}
        </button>
      </div>
    </div>
  )
}

function DeclineForm({ onDecline, onCancel }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (saving) return
    if (!reason.trim()) return setError('Give a reason so the requester knows why.')
    setSaving(true)
    try {
      await onDecline(reason.trim())
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="release">
      <label>
        Reason for declining
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      </label>
      {error && <p className="form__error">{error}</p>}
      <div className="detail__actions">
        <button type="button" className="btn btn--ghost" disabled={saving} onClick={onCancel}>Cancel</button>
        <button type="button" className="btn btn--danger" disabled={saving} onClick={submit}>
          {saving ? 'Declining…' : 'Decline request'}
        </button>
      </div>
    </div>
  )
}

// A request the signed-in department was asked for: start, release or decline it.
// `store` is useRecords() (or the Admin store, which includes it). `mine` is the asked
// department; it can release one of its own documents (Admin: any document).
export default function RequestDetail({ request, documents, store, mine, onClose }) {
  const [mode, setMode] = useState(null) // null | 'release' | 'decline'
  const [starting, setStarting] = useState(false)
  const released = documents.find((d) => d.id === request.documentId)
  const overdue = isOverdue(request)
  const releasable = documents.filter(
    (d) => (d.status === 'approved' || d.status === 'released') && (mine === 'Admin Dept' || d.department === mine),
  )

  async function start() {
    if (starting) return
    setStarting(true)
    try {
      await store.startRequest(request.id)
    } finally {
      setStarting(false)
    }
  }

  async function upload(fields, file) {
    await store.releaseWithFile(request.id, fields, file)
    setMode(null)
  }

  return (
    <aside className="detail" aria-label={`Request ${request.id}`}>
      <header className="detail__head">
        <div>
          <small>{request.id}</small>
          <h2>{request.title}</h2>
          <span className={`status status--${request.status}`}>{REQUEST_STATUS[request.status]}</span>
          {request.urgent && isOpen(request) && <span className="tag tag--warn">Urgent</span>}
          {overdue && <span className="tag tag--danger">Overdue</span>}
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} />
        </button>
      </header>

      <dl className="detail__facts">
        <dt>From</dt>
        <dd>{request.department}</dd>
        <dt>Requested by</dt>
        <dd>{request.requester}</dd>
        <dt>Asked of</dt>
        <dd>{request.to}</dd>
        {request.purpose && (
          <>
            <dt>Purpose</dt>
            <dd>{request.purpose}</dd>
          </>
        )}
        <dt>Due</dt>
        <dd className={overdue ? 'is-overdue' : ''}>{fmtDue(request.due)}</dd>
        <dt>Logged</dt>
        <dd>{fmtWhen(request.createdAt)}</dd>
      </dl>

      {request.status === 'released' && (
        <div className="detail__result">
          {released ? (
            <>
              <FileText size={18} />
              <span>
                <strong>{released.title}</strong>
                <small>{released.refNo || released.id}</small>
              </span>
              {released.file?.url ? (
                <a
                  className="btn btn--ghost"
                  href={released.file.url}
                  download={released.file.name}
                  onClick={() => released.dbId && logAuditEvent('document.download', released.dbId)}
                >
                  <Download size={14} /> Open
                </a>
              ) : released.file ? (
                <small>File link unavailable</small>
              ) : null}
            </>
          ) : (
            <span>Released as a paper copy.</span>
          )}
        </div>
      )}

      {request.status === 'declined' && (
        <div className="detail__result detail__result--declined">
          <span><strong>Reason:</strong> {request.declineReason}</span>
        </div>
      )}

      {isOpen(request) && mode === null && (
        <div className="detail__actions">
          {request.status === 'pending' && (
            <button type="button" className="btn btn--ghost" disabled={starting} onClick={start}>
              {starting ? 'Starting…' : 'Start preparing'}
            </button>
          )}
          <button type="button" className="btn btn--primary" disabled={starting} onClick={() => setMode('release')}>Release</button>
          <button type="button" className="btn btn--ghost btn--ghost-danger" disabled={starting} onClick={() => setMode('decline')}>Decline</button>
        </div>
      )}

      {mode === 'release' && (
        <ReleaseForm
          request={request}
          documents={releasable}
          docTypes={store.docTypes}
          onRelease={async (docId) => {
            await store.releaseRequest(request.id, docId)
            setMode(null)
          }}
          onUpload={upload}
          onCancel={() => setMode(null)}
        />
      )}

      {mode === 'decline' && (
        <DeclineForm
          onDecline={async (reason) => {
            await store.declineRequest(request.id, reason)
            setMode(null)
          }}
          onCancel={() => setMode(null)}
        />
      )}

      <h3 className="panel__title detail__history-title">History</h3>
      <ol className="detail__history">
        {[...request.history].reverse().map((h, i) => (
          <li key={i}>
            <strong>{h.action}</strong>
            <small>{h.by} · {fmtWhen(h.at)}</small>
          </li>
        ))}
      </ol>
    </aside>
  )
}
