import { useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import IssuedPanel from './IssuedPanel.jsx'
import { logAuditEvent } from '../lib/audit.js'
import { isIssued } from '../utils/issuances.js'
import { fmtWhen } from '../utils/date.js'
import { canDecline, DOC_STATUS, docSteps, NEXT_STEP } from '../utils/documents.js'
import DocumentAttachment from './DocumentAttachment.jsx'
import RoutePanel from './RoutePanel.jsx'
import { usePendingAction, useRecordForm } from '../utils/usePendingAction.js'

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
  // The decline form closes itself once the decline goes through; a failure keeps the reason.
  const [form, openForm, closeForm] = useRecordForm(doc.history.length)
  const declining = form === 'decline'
  const { busy, error: failed, run, clearError } = usePendingAction(`document:${doc.id}`, {
    version: doc.history.length,
    // Focus moves only once the document has changed, not when the store reported a failure.
    onSuccess: (name) => name === 'decline' && heading.current?.focus(),
  })
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const heading = useRef(null)
  const next = NEXT_STEP[doc.status]

  function decline() {
    if (busy) return
    if (!reason.trim()) return setError('Give a reason so the uploader knows what to fix.')
    setError('')
    run('decline', () => onDecline(reason.trim()))
  }

  function advance() {
    run(next.to === 'released' ? 'released' : 'advance', onAdvance)
  }

  function cancelDecline() {
    closeForm()
    clearError()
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
          readOnly={Boolean(busy)}
          aria-invalid={Boolean(error || failed)}
          aria-describedby={error || failed ? 'document-decline-error' : undefined}
          autoFocus
        />
      </label>
      {(error || failed) && <p className="form__error" id="document-decline-error" role="alert">{error || failed}</p>}
      <div className="detail__actions">
        <button className="btn btn--ghost" onClick={cancelDecline} disabled={Boolean(busy)}>Cancel</button>
        <button className="btn btn--danger" onClick={decline} disabled={Boolean(busy)} aria-busy={Boolean(busy)}>{busy ? 'Declining…' : 'Decline document'}</button>
      </div>
    </div>
  ) : (next || canDecline(doc)) && (
    <>
      {failed && <p className="form__error" role="alert">{failed}</p>}
      <div className="detail__actions">
        {next && (
          <button className="btn btn--primary" onClick={advance} disabled={Boolean(busy)} aria-busy={busy === 'advance' || busy === 'released'}>
            {busy === 'advance' || busy === 'released' ? 'Saving…' : next.label}
          </button>
        )}
        {canDecline(doc) && (
          <button className="btn btn--ghost btn--ghost-danger" disabled={Boolean(busy)} onClick={() => openForm('decline')}>{busy === 'decline' ? 'Declining…' : 'Decline'}</button>
        )}
      </div>
    </>
  )

  const signedNote = () => doc.originalFile && (
    <>
      Signed by the Chief
      {doc.originalFile.url && (
        <>
          {' · '}
          <a href={doc.originalFile.url} onClick={() => doc.dbId && logAuditEvent('document.view', doc.dbId, { original: true })} target="_blank" rel="noreferrer">unsigned original</a>
        </>
      )}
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
    <aside className="detail" aria-label={`Document ${doc.id}`}>
      <header className="detail__head">
        <div>
          <small>{doc.refNo ? `${doc.id} · ${doc.refNo}` : doc.id}</small>
          <h2 ref={heading}>{doc.title}</h2>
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

      <DocumentFacts doc={doc} typeLabel={typeLabel} issued={issued} />

      {/* Previews the file inline, with a link that opens files the browser can't preview here
          (live storage links) in a new tab. */}
      <DocumentAttachment file={doc.file} onView={() => doc.dbId && logAuditEvent('document.view', doc.dbId)} onDownload={() => doc.dbId && logAuditEvent('document.download', doc.dbId)} />
      {doc.originalFile && <p className="detail__signed">{signedNote()}</p>}

      {!routed && doc.status === 'declined' && (
        <div className="detail__result detail__result--declined">
          <span><strong>Reason:</strong> {doc.declineReason}</span>
        </div>
      )}

      {reviewActions}
      {history}
    </aside>
  )
}

function DocumentFacts({ doc, typeLabel, issued }) {
  return (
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
}
