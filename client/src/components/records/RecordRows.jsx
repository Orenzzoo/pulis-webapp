import { activityLabel } from '../../utils/activity.js'
import { fmtAgo, fmtDue, isOverdue } from '../../utils/date.js'
import { DOC_STATUS } from '../../utils/documents.js'
import { isOpen, REQUEST_STATUS } from '../../utils/requests.js'
import { routeProgress } from '../../utils/routes.js'

function Row({ id, selected, fresh, onSelect, title, meta, side }) {
  return (
    <li>
      <button
        type="button"
        className={`recrow${selected ? ' is-selected' : ''}${fresh ? ' is-new' : ''}`}
        data-record-id={id}
        aria-current={selected ? 'true' : undefined}
        onClick={onSelect}
      >
        <span className="recrow__dot" aria-hidden="true" />
        <span className="recrow__main">
          <strong>{fresh && <span className="recmod__sr">New: </span>}{title}</strong>
          <small>
            {fresh && <span className="recrow__newmark">{activityLabel(fresh.last)}</span>}
            {meta}
          </small>
        </span>
        <span className="recrow__side">{side}</span>
      </button>
    </li>
  )
}

// `party` is who to show: 'from' (who asked us), 'to' (who we asked) or 'both' (the Chief).
export function RequestRows({ requests, selectedId, party, newFor, onSelect, label }) {
  return (
    <ul className="recrows" aria-label={label}>
      {requests.map((r) => {
        const who = party === 'to' ? `Asked of ${r.to}` : party === 'both' ? `${r.department} → ${r.to}` : r.department
        const overdue = isOverdue(r)
        return (
          <Row
            key={r.id}
            id={r.id}
            selected={r.id === selectedId}
            fresh={newFor(r)}
            onSelect={() => onSelect(r)}
            title={r.title}
            meta={<><span className="recrow__id">{r.id}</span> · {who} · {r.requester}</>}
            side={(
              <>
                <span className={`status status--${r.status}`}>{REQUEST_STATUS[r.status]}</span>
                <span className="recrow__chips">
                  {r.urgent && isOpen(r) && <span className="tag tag--warn">Urgent</span>}
                  {isOpen(r) && <span className={`recrow__due${overdue ? ' is-overdue' : ''}`}>{overdue ? 'Overdue · ' : 'Due '}{fmtDue(r.due)}</span>}
                </span>
              </>
            )}
          />
        )
      })}
    </ul>
  )
}

// `origin(doc)` -> { dept, how }. `waiting` shows how long each has waited at our stop instead.
export function DocumentRows({ documents, selectedId, typeLabel, origin, newFor, onSelect, label, waitingSince }) {
  return (
    <ul className="recrows" aria-label={label}>
      {documents.map((d) => {
        const from = origin(d)
        return (
          <Row
            key={d.id}
            id={d.id}
            selected={d.id === selectedId}
            fresh={newFor(d)}
            onSelect={() => onSelect(d)}
            title={d.title}
            meta={<><span className="recrow__id">{d.refNo || d.id}</span> · {typeLabel(d.type)} · {from.dept} · {from.how}{d.route ? ` · ${routeProgress(d)}` : ''}</>}
            side={(
              <>
                <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>
                <span className="recrow__due">{fmtAgo(waitingSince ? waitingSince(d) : d.updatedAt)}</span>
              </>
            )}
          />
        )
      })}
    </ul>
  )
}
