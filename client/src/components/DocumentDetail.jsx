import { useRef, useState } from 'react'
import { Check, Download, ExternalLink, FileText, X } from 'lucide-react'
import IssuedPanel from './IssuedPanel.jsx'
import { logAuditEvent } from '../lib/audit.js'
import { isIssued } from '../utils/issuances.js'
import { fmtWhen } from '../utils/date.js'
import { canDecline, DOC_STATUS, docSteps, fmtSize, NEXT_STEP } from '../utils/documents.js'
import DocumentAttachment from './DocumentAttachment.jsx'
import RoutePanel from './RoutePanel.jsx'

// In review -> Validating -> Approved/Declined -> Released
function StatusTracker({ doc }) {
  return (
    <ol className="tracker" aria-label="Review progress">
      {docSteps(doc).map(({ label, state }) => (
        <li key={label} className={`tracker__step is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="tracker__dot">
            {state === 'done' && <Check size={12} strokeWidth={3} />}
            {state === 'failed' && <X size={12} strokeWidth={3} />}
          </span>
          <span className="tracker__label">{label}</span>
        </li>
      ))}
    </ol>
  )
}

// Without onAdvance/onDecline it's read-only: departments track their uploads, Admin reviews them.
// A document sent along a path shows the path instead of Admin's review steps; `mine` and
// `routeActions` ({ onApprove, onReturn, onResend, onPrinted }) let the right department act on it.
// A memo or order from the Chief shows who it went to; `onAcknowledge` lets a recipient confirm it.
export default function DocumentDetail({ doc, typeLabel, onAdvance, onDecline, onClose, mine, routeActions = {}, workspace = false, onAcknowledge }) {
  const routed = Boolean(doc.route)
  const issued = isIssued(doc)
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const heading = useRef(null)
  const declineButton = useRef(null)
  const next = NEXT_STEP[doc.status]

  function decline() {
    if (!reason.trim()) return setError('Give a reason so the uploader knows what to fix.')
    onDecline(reason.trim())
    setDeclining(false)
    if (workspace) heading.current?.focus()
  }

  function cancelDecline() {
    setDeclining(false)
    if (!workspace) return
    setError('')
    requestAnimationFrame(() => declineButton.current?.focus({ preventScroll: true }))
  }

  // Admin's review steps don't apply once a document is on a path.
  const reviewActions = !onAdvance || routed ? null : declining ? (
    <div className="release">
      <label>
        Reason for declining
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'document-decline-error' : undefined}
          autoFocus
        />
      </label>
      {error && <p className="form__error" id="document-decline-error" role="alert">{error}</p>}
      <div className="detail__actions">
        <button className="btn btn--ghost" onClick={cancelDecline}>Cancel</button>
        <button className="btn btn--danger" onClick={decline}>Decline document</button>
      </div>
    </div>
  ) : (next || canDecline(doc)) && (
    <div className="detail__actions">
      {next && (
        <button className="btn btn--primary" onClick={() => {
          onAdvance()
          if (workspace && next.to === 'released') heading.current?.focus()
        }}>{next.label}</button>
      )}
      {canDecline(doc) && (
        <button ref={declineButton} className="btn btn--ghost btn--ghost-danger" onClick={() => setDeclining(true)}>Decline</button>
      )}
    </div>
  )

  // Classic appends this to the file size, so it leads with a separator; the workspace shows it alone.
  const signedNote = (lead) => doc.originalFile && (
    <>
      {lead ? ' · Signed by the Chief · ' : 'Signed by the Chief · '}
      <a href={doc.originalFile.url} onClick={() => doc.dbId && logAuditEvent('document.view', doc.dbId, { original: true })} target="_blank" rel="noreferrer">unsigned original</a>
    </>
  )

  const history = (
    <>
      <h3 className="panel__title detail__history-title">History</h3>
      <ol className="detail__history">
        {[...doc.history].reverse().map((entry, index) => (
          <li key={index}>
            <strong>{entry.action}</strong>
            <small>{entry.by} · {fmtWhen(entry.at)}</small>
          </li>
        ))}
      </ol>
    </>
  )

  return (
    <aside className={`detail${workspace ? ' document-detail--workspace' : ''}`} aria-label={`Document ${doc.id}`}>
      <header className="detail__head">
        <div>
          <small>{doc.refNo ? `${doc.id} · ${doc.refNo}` : doc.id}</small>
          <h2 ref={heading} tabIndex={workspace ? -1 : undefined}>{doc.title}</h2>
          <span className={`status status--${doc.status}`} role={workspace ? 'status' : undefined}>{DOC_STATUS[doc.status]}</span>
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} />
        </button>
      </header>

      {issued ? (
        <IssuedPanel doc={doc} mine={mine} onAcknowledge={onAcknowledge} />
      ) : routed ? (
        <RoutePanel
          doc={doc}
          mine={mine}
          onApprove={routeActions.onApprove}
          onSignOff={routeActions.onSignOff}
          onReturn={routeActions.onReturn}
          onResend={routeActions.onResend}
          onPrinted={routeActions.onPrinted}
        />
      ) : (
        <StatusTracker doc={doc} />
      )}

      {workspace && reviewActions}
      <DocumentFacts doc={doc} typeLabel={typeLabel} issued={issued} workspace={workspace} />

      {workspace ? <><DocumentAttachment file={doc.file} onView={() => doc.dbId && logAuditEvent('document.view', doc.dbId)} onDownload={() => doc.dbId && logAuditEvent('document.download', doc.dbId)} />{doc.originalFile && <p className="detail__signed">{signedNote(false)}</p>}</> : (
        <div className="docfile">
          <FileText size={20} />
          {doc.file ? (
            <>
              <span>
                <strong>{doc.file.name}</strong>
                <small>{fmtSize(doc.file.size)}{signedNote(true)}</small>
              </span>
              <a className="btn btn--ghost btn--sm" href={doc.file.url} onClick={() => doc.dbId && logAuditEvent('document.view', doc.dbId)} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> View
              </a>
              <a className="btn btn--ghost btn--sm" href={doc.file.url} onClick={() => doc.dbId && logAuditEvent('document.download', doc.dbId)} download={doc.file.name} aria-label="Download" title="Download">
                <Download size={14} />
              </a>
            </>
          ) : <span><strong>Sample record</strong><small>No file attached in this demo data.</small></span>}
        </div>
      )}

      {!routed && doc.status === 'declined' && (
        <div className="detail__result detail__result--declined">
          <span><strong>Reason:</strong> {doc.declineReason}</span>
        </div>
      )}

      {!workspace && reviewActions}
      {workspace ? <section className="record-history">{history}</section> : history}
    </aside>
  )
}

function DocumentFacts({ doc, typeLabel, issued, workspace }) {
  const facts = (
    <dl className="detail__facts">
        <dt>Type</dt>
        <dd>{typeLabel}</dd>
        <dt>Department</dt>
        <dd>{doc.department}</dd>
        <dt>{issued ? 'Issued by' : 'Uploaded by'}</dt>
        <dd>{doc.uploadedBy}</dd>
        <dt>{issued ? 'Issued' : 'Uploaded'}</dt>
        <dd>{fmtWhen(doc.createdAt)}</dd>
        {doc.notes && (
          <>
            <dt>Notes</dt>
            <dd>{doc.notes}</dd>
          </>
        )}
    </dl>
  )
  return workspace ? (
    <section>
      <h3 className="detail__section-heading">Document details</h3>
      {facts}
    </section>
  ) : facts
}
