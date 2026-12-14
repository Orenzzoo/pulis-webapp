import { Check, Download, ExternalLink, FileText, X } from 'lucide-react'
import { logAuditEvent } from '../lib/audit.js'
import DocumentAttachment from './DocumentAttachment.jsx'
import { fmtDue, fmtWhen, isOverdue } from '../utils/date.js'
import { isOpen, REQUEST_STATUS } from '../utils/requests.js'

// Sent -> Being prepared -> Released / Declined, from the side of the department that asked.
function steps(request) {
  const { status } = request
  const closed = status === 'released' || status === 'declined'
  return [
    { label: 'Sent', state: 'done' },
    { label: 'Being prepared', state: closed ? 'done' : status === 'in_progress' ? 'current' : 'todo' },
    {
      label: status === 'declined' ? 'Declined' : 'Released',
      state: status === 'released' ? 'done' : status === 'declined' ? 'failed' : 'todo',
    },
  ]
}

// `workspace` is the side-inspector version: the heading takes focus and the released file goes
// through DocumentAttachment like uploads do. The close button stays; phones hide it for the back button.
export default function MyRequestDetail({ request, documents, onClose, workspace = false }) {
  const released = documents.find((d) => d.id === request.documentId)
  const overdue = isOverdue(request)
  const viewed = () => released?.dbId && logAuditEvent('document.view', released.dbId)
  const downloaded = () => released?.dbId && logAuditEvent('document.download', released.dbId)

  const history = (
    <>
      <h3 className="panel__title detail__history-title">History</h3>
      <ol className="detail__history">
        {[...request.history].reverse().map((h, i) => (
          <li key={i}>
            <strong>{h.action}</strong>
            <small>{h.by} · {fmtWhen(h.at)}</small>
          </li>
        ))}
      </ol>
    </>
  )

  return (
    <aside className={workspace ? 'detail document-detail--workspace request-detail' : 'detail'} aria-label={`Request ${request.id}`}>
      <header className="detail__head">
        <div>
          <small>{request.id}</small>
          <h2 tabIndex={workspace ? -1 : undefined}>{request.title}</h2>
          <span className={`status status--${request.status}`} role={workspace ? 'status' : undefined}>{REQUEST_STATUS[request.status]}</span>
          {request.urgent && isOpen(request) && <span className="tag tag--warn">Urgent</span>}
          {overdue && <span className="tag tag--danger">Overdue</span>}
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} />
        </button>
      </header>

      <ol className="tracker tracker--3" aria-label="Request progress">
        {steps(request).map(({ label, state }) => (
          <li key={label} className={`tracker__step is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="tracker__dot">
              {state === 'done' && <Check size={12} strokeWidth={3} />}
              {state === 'failed' && <X size={12} strokeWidth={3} />}
            </span>
            <span className="tracker__label">{label}</span>
          </li>
        ))}
      </ol>

      <dl className="detail__facts">
        <dt>Asked of</dt>
        <dd>{request.to}</dd>
        <dt>Requested by</dt>
        <dd>{request.requester}</dd>
        {request.purpose && (
          <>
            <dt>Purpose</dt>
            <dd>{request.purpose}</dd>
          </>
        )}
        <dt>Needed by</dt>
        <dd className={overdue ? 'is-overdue' : ''}>{fmtDue(request.due)}</dd>
        <dt>Sent</dt>
        <dd>{fmtWhen(request.createdAt)}</dd>
        {workspace && request.status === 'released' && (
          <>
            <dt>Released</dt>
            <dd>{released ? `${released.title}, ${released.refNo || released.id}` : `As a paper copy. Pick it up from the ${request.to}.`}</dd>
          </>
        )}
      </dl>

      {!workspace && request.status === 'released' && (
        <div className="detail__result">
          {released ? (
            <>
              <FileText size={18} />
              <span>
                <strong>{released.title}</strong>
                <small>{released.refNo || released.id}</small>
              </span>
              {released.file ? (
                <>
                  <a
                    className="btn btn--ghost btn--sm"
                    href={released.file.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={viewed}
                  >
                    <ExternalLink size={14} /> View
                  </a>
                  <a
                    className="btn btn--ghost btn--sm"
                    href={released.file.url}
                    download={released.file.name}
                    aria-label="Download"
                    title="Download"
                    onClick={downloaded}
                  >
                    <Download size={14} />
                  </a>
                </>
              ) : (
                <small>Sample record, no file in this demo.</small>
              )}
            </>
          ) : (
            <span>Released as a paper copy. Pick it up from the {request.to}.</span>
          )}
        </div>
      )}

      {workspace && request.status === 'released' && released && (
        <DocumentAttachment file={released.file} onView={viewed} onDownload={downloaded} />
      )}

      {request.status === 'declined' && (
        <div className="detail__result detail__result--declined">
          <span><strong>Reason:</strong> {request.declineReason}</span>
        </div>
      )}

      {isOpen(request) && (
        <p className="detail__hint">
          The {request.to} {request.status === 'pending' ? "hasn't started on this yet" : 'is preparing this'}. You'll see the
          document here once it's released.
        </p>
      )}

      {workspace ? <section className="record-history">{history}</section> : history}
    </aside>
  )
}
