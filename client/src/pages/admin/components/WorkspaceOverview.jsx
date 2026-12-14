import { Link } from 'react-router-dom'
import { fmtAgo, fmtDue, isOverdue } from '../../../utils/date.js'
import { DOC_STATUS } from '../../../utils/documents.js'
import OverviewSchedule from './OverviewSchedule.jsx'
import '../WorkspaceOverview.css'

const priorityIssue = (issue) => issue.type === 'AWOL' || issue.type === 'Incident'

function OverviewList({ title, summary, rows, moreTo, moreLabel, empty, standalone = false }) {
  const Heading = standalone ? 'h2' : 'h3'
  return (
    <section className={standalone ? 'overview-section overview-list overview-uploads' : 'overview-list'}>
      <header className="overview-list__head">
        <div>
          <Heading>{title}</Heading>
          {summary && <p>{summary}</p>}
        </div>
        {moreTo && <Link className="overview-link" to={moreTo}>{moreLabel}</Link>}
      </header>
      {rows.length ? (
        <ul>
          {rows.map(({ id, title: rowTitle, meta, to, status, tone }) => {
            const rowContent = (
              <>
                <span className="overview-list__text"><strong>{rowTitle}</strong><small>{meta}</small></span>
                {status && <span className={`overview-list__status${tone ? ` is-${tone}` : ''}`}>{status}</span>}
              </>
            )
            return (
              <li key={id}>
                {to ? <Link className="overview-list__row" to={to}>{rowContent}</Link> : (
                  <div className="overview-list__row">{rowContent}</div>
                )}
              </li>
            )
          })}
        </ul>
      ) : <p className="overview-list__empty">{empty}</p>}
    </section>
  )
}

export default function WorkspaceOverview({
  greeting, date, stats, requests, issues, documents, requestsRoute, documentsRoute, attendanceTo,
  shifts, personnel, scheduleExpanded, onToggleSchedule, onSelectShift,
}) {
  const overdueCount = requests.filter(isOverdue).length
  const requestRows = requests.slice(0, 4).map((request) => {
    const overdue = isOverdue(request)
    return {
      id: request.id,
      title: request.title,
      meta: `${request.department} · ${fmtDue(request.due)}`,
      to: requestsRoute({ id: request.id }),
      status: overdue ? 'Overdue' : request.urgent ? 'Urgent' : '',
      tone: overdue ? 'danger' : 'warn',
    }
  })
  const issueRows = [...issues]
    .sort((a, b) => Number(priorityIssue(b)) - Number(priorityIssue(a)))
    .slice(0, 4)
    .map((issue) => ({
      id: issue.id,
      title: issue.title,
      meta: `Filed ${issue.filed}`,
      status: issue.type,
      tone: issue.type === 'AWOL' ? 'danger' : issue.type === 'Incident' ? 'warn' : '',
    }))
  const uploadRows = documents.slice(0, 4).map((document) => ({
    id: document.id,
    title: document.title,
    meta: `${document.department} · ${fmtAgo(document.createdAt)}`,
    to: documentsRoute({ id: document.id }),
    status: DOC_STATUS[document.status],
  }))

  return (
    <div className="workspace-overview">
      <header className="overview-intro">
        <p>{date}</p>
        <h2>{greeting}, Admin</h2>
      </header>

      <div className="overview-content">
        <section className="overview-section overview-summary" aria-labelledby="overview-summary-title">
          <header className="overview-section__head">
            <h2 id="overview-summary-title">Personnel summary</h2>
            {attendanceTo && <Link className="overview-link" to={attendanceTo} title="Opens in the original view">Take attendance</Link>}
          </header>
          <dl>
            {stats.map(({ label, value, note, tone }) => (
              <div key={label} className={tone === 'danger' && value > 0 ? 'is-attention' : undefined}>
                <dt>{label}</dt>
                <dd><strong>{value}</strong><small>{note}</small></dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="overview-section overview-attention" aria-labelledby="overview-attention-title">
          <header className="overview-section__head">
            <h2 id="overview-attention-title">Needs attention</h2>
          </header>
          <div className="overview-attention__body">
            <OverviewList
              title="Upcoming requests"
              summary={<>{overdueCount > 0 && <><span className="overview-overdue">{overdueCount} overdue</span> · </>}{requests.length} open</>}
              rows={requestRows}
              moreTo={requestsRoute()}
              moreLabel="View all requests"
              empty="No open requests."
            />
            <OverviewList title="Personnel issues" rows={issueRows} empty="No personnel issues to display." />
          </div>
        </section>
        <OverviewSchedule
          shifts={shifts}
          personnel={personnel}
          expanded={scheduleExpanded}
          onToggle={onToggleSchedule}
          onSelect={onSelectShift}
        />
        <OverviewList
          title="Recent uploads"
          rows={uploadRows}
          moreTo={documentsRoute()}
          moreLabel="View all documents"
          empty="No recent uploads."
          standalone
        />
      </div>
    </div>
  )
}
