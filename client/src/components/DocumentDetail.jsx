import { useState } from 'react'
import { Check, Download, ExternalLink, FileText, X } from 'lucide-react'
import { logAuditEvent } from '../lib/audit.js'
import { fmtWhen } from '../utils/date.js'
import { canDecline, DOC_STATUS, docSteps, fmtSize, NEXT_STEP } from '../utils/documents.js'
import IssuedPanel from './IssuedPanel.jsx'
import RoutePanel from './RoutePanel.jsx'
import { isIssued } from '../utils/issuances.js'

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
export default function DocumentDetail({ doc, typeLabel, onAdvance, onDecline, onClose, mine, routeActions = {}, onAcknowledge }) {
  const routed = Boolean(doc.route)
  const issued = isIssued(doc)
  const [declining, setDeclining] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const next = NEXT_STEP[doc.status]

  async function advance() {
    if (busy || !onAdvance) return
    setBusy(true)
    try {
      await onAdvance()
    } finally {
      setBusy(false)
    }
  }

  async function decline() {
    if (busy) return
    if (!reason.trim()) return setError('Give a reason so the uploader knows what to fix.')
    setBusy(true)
    try {
      await onDecline(reason.trim())
      setDeclining(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="detail" aria-label={`Document ${doc.id}`}>
      <header className="detail__head">
        <div>
          <small>{doc.refNo ? `${doc.id} · ${doc.refNo}` : doc.id}</small>
          <h2>{doc.title}</h2>
          <span className={`status status--${doc.status}`}>{DOC_STATUS[doc.status]}</span>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close details">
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

      <div className="docfile">
        <FileText size={20} />
        {doc.file ? (
          <>
            <span>
              <strong>{doc.file.name}</strong>
              <small>
                {fmtSize(doc.file.size)}
                {doc.originalFile && (
                  <>
                    {' · Signed by the Chief'}
                    {doc.originalFile.url && (
                      <>
                        {' · '}
                        <a
                          href={doc.originalFile.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => doc.dbId && logAuditEvent('document.view', doc.dbId, { original: true })}
                        >
                          unsigned original
                        </a>
                      </>
                    )}
                  </>
                )}
              </small>
            </span>
            {doc.file.url ? (
              <>
                <a
                  className="btn btn--ghost btn--sm"
                  href={doc.file.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => doc.dbId && logAuditEvent('document.view', doc.dbId)}
                >
                  <ExternalLink size={14} /> View
                </a>
                <a
                  className="btn btn--ghost btn--sm"
                  href={doc.file.url}
                  download={doc.file.name}
                  aria-label="Download"
                  title="Download"
                  onClick={() => doc.dbId && logAuditEvent('document.download', doc.dbId)}
                >
                  <Download size={14} />
                </a>
              </>
            ) : (
              <small>File link unavailable</small>
            )}
          </>
        ) : (
          <span>
            <strong>Sample record</strong>
            <small>No file attached in this demo data.</small>
          </span>
        )}
      </div>

      {!routed && doc.status === 'declined' && (
        <div className="detail__result detail__result--declined">
          <span><strong>Reason:</strong> {doc.declineReason}</span>
        </div>
      )}

      {!routed && onAdvance && !declining && (next || canDecline(doc)) && (
        <div className="detail__actions">
          {next && (
            <button type="button" className="btn btn--primary" disabled={busy} onClick={advance}>
              {busy ? 'Updating…' : next.label}
            </button>
          )}
          {canDecline(doc) && (
            <button type="button" className="btn btn--ghost btn--ghost-danger" disabled={busy} onClick={() => setDeclining(true)}>
              Decline
            </button>
          )}
        </div>
      )}

      {declining && (
        <div className="release">
          <label>
            Reason for declining
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </label>
          {error && <p className="form__error">{error}</p>}
          <div className="detail__actions">
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setDeclining(false)}>Cancel</button>
            <button type="button" className="btn btn--danger" disabled={busy} onClick={decline}>
              {busy ? 'Declining…' : 'Decline document'}
            </button>
          </div>
        </div>
      )}

      <h3 className="panel__title detail__history-title">History</h3>
      <ol className="detail__history">
        {[...doc.history].reverse().map((h, i) => (
          <li key={i}>
            <strong>{h.action}</strong>
            <small>{h.by} · {fmtWhen(h.at)}</small>
          </li>
        ))}
      </ol>
    </aside>
  )
}
