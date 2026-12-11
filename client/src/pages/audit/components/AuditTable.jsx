import { ChevronRight } from 'lucide-react'
import { fmtAgo, fmtWhen } from '../../../utils/date.js'
import { actionInfo, formatEntity, isClientReported, summarizeDetail } from '../utils/auditLog.js'

// Read-only audit log table with pagination footer. Clicking a row opens AuditDetailModal.
export default function AuditTable({
  entries,
  total,
  fromNum,
  toNum,
  liveFilteredNote = '',
  currentPage,
  totalPages,
  onPage,
  onSelect,
}) {
  return (
    <>
      <div className="reqtable" role="table" aria-label="Audit log entries">
        <div className="reqtable__head audittable__head" role="row">
          <span role="columnheader">When</span>
          <span role="columnheader">Actor</span>
          <span role="columnheader">Action</span>
          <span role="columnheader">Details</span>
          <span role="columnheader" style={{ textAlign: 'right' }}>
            Inspect
          </span>
        </div>
        {entries.map((entry) => {
          const meta = actionInfo(entry.action)
          const summary = summarizeDetail(entry)
          const clientLogged = isClientReported(entry)
          return (
            <button
              key={entry.id}
              type="button"
              role="row"
              className="reqtable__row audittable__row"
              onClick={() => onSelect(entry)}
            >
              <span className="audittable__when" role="cell">
                <strong>{fmtAgo(entry.createdAt)}</strong>
                <small>{fmtWhen(entry.createdAt)}</small>
              </span>
              <span className="audittable__actor" role="cell">
                <strong>
                  {entry.actor.name}
                  {entry.actor.isSystem && <span className="tag tag--neutral">System</span>}
                  {!entry.actor.isSystem && !entry.actor.isActive && <span className="tag tag--danger">Disabled</span>}
                </strong>
                <small>{entry.actor.department || entry.actor.username || '—'}</small>
              </span>
              <span className="audittable__action" role="cell">
                <span className={`tag tag--${meta.tone}`}>{meta.label}</span>
                <small>{formatEntity(entry.entity)}</small>
              </span>
              <span className="audittable__detail" role="cell">
                <strong>{summary}</strong>
                {clientLogged && <small>Recorded by web client</small>}
              </span>
              <span className="audittable__open" role="cell">
                Details <ChevronRight size={15} />
              </span>
            </button>
          )
        })}
      </div>

      <div className="audit__foot">
        <span>
          Showing <strong>{fromNum}–{toNum}</strong> of <strong>{total}</strong> events{liveFilteredNote} · Page{' '}
          <strong>{currentPage}</strong> of <strong>{totalPages}</strong>
        </span>
        <nav className="audit__pages" aria-label="Audit log pages">
          <button
            type="button"
            className="audit__pagebtn"
            disabled={currentPage <= 1}
            onClick={() => onPage(currentPage - 1)}
          >
            ← Previous
          </button>
          <button
            type="button"
            className="audit__pagebtn"
            disabled={currentPage >= totalPages}
            onClick={() => onPage(currentPage + 1)}
          >
            Next →
          </button>
        </nav>
      </div>
    </>
  )
}
