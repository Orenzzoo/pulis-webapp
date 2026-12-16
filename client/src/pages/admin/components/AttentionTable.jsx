import { fmtDue, isOverdue } from '../../../utils/date.js'
import { REQUEST_STATUS } from '../../../utils/requests.js'

const ISSUE_TONE = { AWOL: 'danger', Leave: 'warn', Incident: 'info', Admin: 'neutral' }

// Overdue and due-today (or urgent) requests get a coloured pill; later ones show the date.
function Due({ request }) {
  if (isOverdue(request)) return <span className="tag tag--danger">Overdue · {fmtDue(request.due)}</span>
  const today = new Date(request.due).toDateString() === new Date().toDateString()
  if (today || request.urgent) return <span className="tag tag--warn">{fmtDue(request.due)}</span>
  return <span className="attention__muted">{fmtDue(request.due)}</span>
}

function RequestRow({ request, onOpen }) {
  return (
    <button className="attention__row" role="row" onClick={() => onOpen(request)}>
      <span role="cell"><span className="kind kind--request">Request</span></span>
      <strong role="cell" className="attention__item">{request.title}</strong>
      <span role="cell" className="attention__from">{request.department} · {request.requester}</span>
      <span role="cell" className="attention__from">
        {REQUEST_STATUS[request.status]}
        {request.urgent && !isOverdue(request) ? ' · Urgent' : ''}
      </span>
      <span role="cell" className="attention__due"><Due request={request} /></span>
    </button>
  )
}

// Issues have no page of their own yet, so their rows aren't clickable.
function IssueRow({ issue }) {
  // "Filed today" / "Filed yesterday", but "Filed Nov 21"
  const filed = /^(today|yesterday)$/i.test(issue.filed) ? issue.filed.toLowerCase() : issue.filed
  return (
    <div className="attention__row" role="row">
      <span role="cell"><span className="kind kind--issue">Issue</span></span>
      <span role="cell" className="attention__item attention__item--stack">
        <strong>{issue.title}</strong>
        <span className="attention__sub">Filed {filed}</span>
      </span>
      {/* An issue has no requester and no deadline, so those columns stay empty for it. */}
      <span role="cell" className="attention__from attention__muted">—</span>
      <span role="cell"><span className={`tag tag--${ISSUE_TONE[issue.type] ?? 'neutral'}`}>{issue.type}</span></span>
      <span role="cell" className="attention__due attention__muted">—</span>
    </div>
  )
}

export default function AttentionTable({ rows, onOpenRequest }) {
  if (rows.length === 0) return <p className="card__empty">Nothing needs attention. You're all caught up.</p>
  return (
    <div className="attention__table" role="table" aria-label="Needs attention">
      <div className="attention__row attention__row--head" role="row">
        <span role="columnheader">Type</span>
        <span role="columnheader">Item</span>
        <span role="columnheader">From</span>
        <span role="columnheader">Status</span>
        <span role="columnheader" className="attention__due">Due</span>
      </div>
      {rows.map(({ kind, item }) =>
        kind === 'request'
          ? <RequestRow key={item.id} request={item} onOpen={onOpenRequest} />
          : <IssueRow key={item.id} issue={item} />,
      )}
    </div>
  )
}
