import { isOpen, REQUEST_STATUS } from '../utils/requests.js'
import { fmtDue, isOverdue } from '../utils/date.js'

// One list of requests. `party` picks the second column: who asked ('from'), who was asked
// ('to'), or both, for views that show requests between any departments.
export default function RequestsTable({ requests, selectedId, onSelect, party = 'from', label = 'Requests' }) {
  const heading = { from: 'Requested by', to: 'Asked of', both: 'From → asked of' }[party]

  return (
    <div className="reqtable" role="table" aria-label={label}>
      <div className="reqtable__head" role="row">
        <span role="columnheader">Request</span>
        <span role="columnheader">{heading}</span>
        <span role="columnheader">Needed by</span>
        <span role="columnheader">Status</span>
      </div>
      {requests.map((r) => (
        <button
          key={r.id}
          role="row"
          className={`reqtable__row ${r.id === selectedId ? 'is-selected' : ''}`}
          onClick={() => onSelect(r)}
        >
          <span className="reqtable__main" role="cell">
            <strong>{r.title}</strong>
            <small>
              {r.id}
              {r.urgent && isOpen(r) && <span className="tag tag--warn">Urgent</span>}
            </small>
          </span>
          <span className="reqtable__dept" role="cell">
            {party === 'to' ? r.to : party === 'both' ? `${r.department} → ${r.to}` : r.department}
            <small>{r.requester}</small>
          </span>
          <span className={`reqtable__due ${isOverdue(r) ? 'is-overdue' : ''}`} role="cell">
            {fmtDue(r.due)}
            {isOverdue(r) && <small>Overdue</small>}
          </span>
          <span role="cell">
            <span className={`status status--${r.status}`}>{REQUEST_STATUS[r.status]}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
