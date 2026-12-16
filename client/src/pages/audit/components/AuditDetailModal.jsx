import { ShieldCheck, X } from 'lucide-react'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import {
  actionInfo,
  detailEntries,
  fmtManilaFull,
  formatEntity,
  isClientReported,
} from '../utils/auditLog.js'

// Read-only detail modal for a single audit log entry. Append-only: no edit or delete actions.
export default function AuditDetailModal({ entry, onClose }) {
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()

  const meta = actionInfo(entry.action)
  const details = detailEntries(entry.detail)
  const clientLogged = isClientReported(entry)

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-detail-title"
      >
        <header className="modal__head">
          <div>
            <div className="auditmodal__badges">
              <span className={`tag tag--${meta.tone}`}>{meta.label}</span>
              <span className="auditmodal__code">{entry.action}</span>
            </div>
            <h2 id="audit-detail-title">{formatEntity(entry.entity)} activity</h2>
            <p>{fmtManilaFull(entry.createdAt)}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="auditmodal__body">
          <dl className="auditfacts">
            <div className="auditfacts__item">
              <dt>Actor</dt>
              <dd>
                <strong>{entry.actor.name}</strong>
                {entry.actor.isSystem && <span className="tag tag--neutral">System</span>}
                {!entry.actor.isSystem && !entry.actor.isActive && <span className="tag tag--danger">Disabled</span>}
              </dd>
            </div>
            <div className="auditfacts__item">
              <dt>Department</dt>
              <dd>{entry.actor.department || '—'}</dd>
            </div>
            <div className="auditfacts__item">
              <dt>Username</dt>
              <dd className="auditfacts__mono">{entry.actor.username || '—'}</dd>
            </div>
            <div className="auditfacts__item">
              <dt>Record</dt>
              <dd>
                {formatEntity(entry.entity)}
                {entry.entityId && <span className="auditfacts__mono"> · {entry.entityId}</span>}
              </dd>
            </div>
            <div className="auditfacts__item">
              <dt>Event ID</dt>
              <dd className="auditfacts__mono">{entry.id}</dd>
            </div>
            <div className="auditfacts__item">
              <dt>IP address</dt>
              <dd className="auditfacts__mono">{entry.ip || 'Not recorded'}</dd>
            </div>
          </dl>

          {clientLogged && (
            <p className="auditmodal__notice">
              Recorded from the web client when the user opened or downloaded this record.
            </p>
          )}

          <section className="auditmodal__details" aria-label="Event details">
            <h3>Recorded details</h3>
            {details.length === 0 ? (
              <p className="auditmodal__empty">No extra details were attached to this event.</p>
            ) : (
              <dl className="auditkv">
                {details.map((row) => (
                  <div key={row.key} className="auditkv__row">
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>

        <footer className="modal__foot auditmodal__foot">
          <span className="auditmodal__readonly">
            <ShieldCheck size={15} aria-hidden="true" /> Append-only audit entry
          </span>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Close
          </button>
        </footer>
      </div>
    </div>
  )
}
