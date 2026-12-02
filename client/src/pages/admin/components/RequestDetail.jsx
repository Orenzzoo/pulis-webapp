import { useEffect, useRef, useState } from 'react'
import { Download, FileText, X } from 'lucide-react'
import { fmtDue, fmtWhen, isOverdue } from '../../../utils/date.js'
import { isOpen, REQUEST_STATUS } from '../../../utils/requests.js'

// Release form: attach an existing document, upload a new one, or mark released physically.
function ReleaseForm({ request, documents, docTypes, onRelease, onUpload, onCancel }) {
  const [mode, setMode] = useState('existing')
  const [docId, setDocId] = useState('')
  const [file, setFile] = useState(null)
  const [type, setType] = useState('personnel_record')
  const [refNo, setRefNo] = useState('')
  const [physical, setPhysical] = useState(false)
  const [error, setError] = useState('')

  function submit() {
    if (mode === 'existing') {
      if (!docId) return setError('Choose the document to release.')
      return onRelease(docId)
    }
    if (mode === 'upload') {
      if (!file) return setError('Choose a file to upload.')
      return onUpload({ type, title: request.title, refNo: refNo.trim(), department: request.department }, file)
    }
    if (!physical) return setError('Tick the box to confirm the paper copy was handed over.')
    return onRelease(null)
  }

  const pick = (m) => () => {
    setMode(m)
    setError('')
  }

  return (
    <div className="release">
      <div className="release__modes" role="group" aria-label="Release method">
        <button aria-pressed={mode === 'existing'} onClick={pick('existing')} autoFocus>From PULIS</button>
        <button aria-pressed={mode === 'upload'} onClick={pick('upload')}>Upload file</button>
        <button aria-pressed={mode === 'physical'} onClick={pick('physical')}>Paper copy</button>
      </div>

      {mode === 'existing' && (
        <label>
          Document (approved or released only)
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
            File (PDF, image or Word)
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" onChange={(e) => setFile(e.target.files[0] ?? null)} />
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

      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="detail__actions">
        <button className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn--primary" onClick={submit}>Confirm release</button>
      </div>
    </div>
  )
}

function DeclineForm({ onDecline, onCancel }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  function submit() {
    if (!reason.trim()) return setError('Give a reason so the requester knows why.')
    onDecline(reason.trim())
  }

  return (
    <div className="release">
      <label>
        Reason for declining
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      </label>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="detail__actions">
        <button className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn--danger" onClick={submit}>Decline request</button>
      </div>
    </div>
  )
}

export default function RequestDetail({ request, documents, store, onClose, workspace = false }) {
  const [mode, setMode] = useState(null) // null | 'release' | 'decline'
  const heading = useRef(null)
  const trigger = useRef(null)
  const released = documents.find((d) => d.id === request.documentId)
  const overdue = isOverdue(request)

  useEffect(() => {
    if (mode || !trigger.current) return
    if (trigger.current.isConnected) trigger.current.focus()
    else heading.current?.focus()
    trigger.current = null
  }, [mode])

  function openForm(event, nextMode) {
    trigger.current = event.currentTarget
    setMode(nextMode)
  }

  function upload(fields, file) {
    const doc = store.addDocument(fields, file, { status: 'released', note: `Uploaded and released for ${request.id}` })
    store.releaseRequest(request.id, doc.id)
    setMode(null)
  }

  return (
    <aside className={workspace ? 'detail request-detail' : 'detail'} aria-label={`Request ${request.id}`}>
      <header className="detail__head">
        <div>
          <small>{request.id}</small>
          <h2 tabIndex={-1} ref={heading}>{request.title}</h2>
          <span className={`status status--${request.status}`} role="status">{REQUEST_STATUS[request.status]}</span>
          {request.urgent && isOpen(request) && <span className="tag tag--warn">Urgent</span>}
          {overdue && <span className="tag tag--danger">Overdue</span>}
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} />
        </button>
      </header>

      {!workspace && <RequestFacts request={request} overdue={overdue} />}

      {request.status === 'released' && (
        <div className="detail__result">
          {released ? (
            <>
              <FileText size={18} aria-hidden="true" />
              <span>
                <strong>{released.title}</strong>
                <small>{released.refNo || released.id}</small>
              </span>
              {released.file && (
                <a className="btn btn--ghost" href={released.file.url} download={released.file.name}>
                  <Download size={14} aria-hidden="true" /> Download
                </a>
              )}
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
            <button
              className={`btn ${workspace ? 'btn--primary' : 'btn--ghost'}`}
              onClick={() => {
                store.startRequest(request.id)
                heading.current?.focus()
              }}
            >
              Start preparing
            </button>
          )}
          <button
            className={`btn ${workspace && request.status === 'pending' ? 'btn--ghost' : 'btn--primary'}`}
            onClick={(event) => openForm(event, 'release')}
          >
            Release
          </button>
          <button className="btn btn--ghost btn--ghost-danger" onClick={(event) => openForm(event, 'decline')}>Decline</button>
        </div>
      )}

      {mode === 'release' && (
        <ReleaseForm
          request={request}
          documents={documents}
          docTypes={store.docTypes}
          onRelease={(docId) => {
            store.releaseRequest(request.id, docId)
            setMode(null)
          }}
          onUpload={upload}
          onCancel={() => setMode(null)}
        />
      )}

      {mode === 'decline' && (
        <DeclineForm
          onDecline={(reason) => {
            store.declineRequest(request.id, reason)
            setMode(null)
          }}
          onCancel={() => setMode(null)}
        />
      )}

      {workspace && <RequestFacts request={request} overdue={overdue} />}

      {workspace ? (
        <section className="record-history">
          <h3 className="detail__history-title">History</h3>
          <RequestHistory history={request.history} />
        </section>
      ) : (
        <>
          <h3 className="panel__title detail__history-title">History</h3>
          <RequestHistory history={request.history} />
        </>
      )}
    </aside>
  )
}

function RequestHistory({ history }) {
  return (
    <ol className="detail__history">
      {[...history].reverse().map((entry, index) => (
        <li key={index}>
          <strong>{entry.action}</strong>
          <small>{entry.by} · {fmtWhen(entry.at)}</small>
        </li>
      ))}
    </ol>
  )
}

function RequestFacts({ request, overdue }) {
  return (
    <dl className="detail__facts">
      <dt>Department</dt>
      <dd>{request.department}</dd>
      <dt>Requested by</dt>
      <dd>{request.requester}</dd>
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
  )
}
