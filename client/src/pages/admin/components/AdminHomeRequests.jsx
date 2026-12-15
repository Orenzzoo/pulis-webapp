import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { REQUEST_STATUS } from '../../../utils/requests.js'
import { filterCounts, filterRows, nextPage, PAGE_SIZE, REQUEST_FILTERS, requestRows } from '../utils/homeRequests.js'
import { dueLabel } from '../utils/stationTime.js'

const DUE_CLASS = { danger: 'tag tag--danger', warn: 'tag tag--warn', muted: 'home-note' }

export default function AdminHomeRequests({ requests, now, requestsPath }) {
  const [filter, setFilter] = useState('all')
  const [limit, setLimit] = useState(PAGE_SIZE)
  const listRef = useRef(null)
  const focusIndex = useRef(-1)
  const rows = requestRows(requests, now)
  const counts = filterCounts(rows)
  const matches = filterRows(rows, filter)
  const shown = matches.slice(0, limit)

  // Runs after the newly revealed rows are in the DOM.
  useEffect(() => {
    if (focusIndex.current < 0) return
    listRef.current?.querySelectorAll(':scope > li > a')[focusIndex.current]?.focus()
    focusIndex.current = -1
  }, [limit])

  function showMore() {
    const page = nextPage(shown.length, matches.length)
    focusIndex.current = page.focusIndex
    setLimit(page.limit)
  }

  function choose(value) {
    setFilter(value)
    setLimit(PAGE_SIZE) // a new filter starts from the first page again
  }

  return (
    <section className="card home-panel" aria-labelledby="home-requests">
      <header className="home-panel__head">
        <h2 id="home-requests">Prioritized requests</h2>
        <span className="home-note"><span className={counts.overdue ? 'home-critical' : undefined}>{counts.overdue} overdue</span> · {counts.today} due today · {counts.all} open</span>
        <Link className="home-link" to={requestsPath}>All requests <ArrowRight size={14} aria-hidden="true" /></Link>
      </header>
      <div className="home-filters">
        <div role="group" aria-label="Filter prioritized requests">
          {REQUEST_FILTERS.map(([value, label]) => (
            <button key={value} type="button" onClick={() => choose(value)} aria-pressed={filter === value}>{label} <span>{counts[value]}</span></button>
          ))}
        </div>
      </div>
      {shown.length ? <ul ref={listRef} className="home-list home-requests" aria-describedby="home-requests-count">
        {shown.map(({ request }) => {
          const due = dueLabel(request, now)
          return (
          <li key={request.id}><Link to={requestsPath + '?id=' + encodeURIComponent(request.id)}>
            <span><strong>{request.title}</strong><small>{request.department} · {request.requester}</small></span>
            <span className={'home-status home-status--' + request.status}>{REQUEST_STATUS[request.status]}</span>
            <time dateTime={request.due} className={DUE_CLASS[due.tone]}>{due.text}</time>
          </Link></li>
          )
        })}
      </ul> : <p className="home-empty" role="status">{filter === 'all' ? 'No open requests.' : 'No open requests match this filter.'}</p>}
      {shown.length > 0 && (
        <footer className="home-panel__foot">
          <span id="home-requests-count" className="home-note" role="status">Showing {shown.length} of {matches.length}</span>
          {matches.length > shown.length && (
            <button type="button" className="home-more" onClick={showMore}>
              Show {nextPage(shown.length, matches.length).revealed} more
            </button>
          )}
        </footer>
      )}
    </section>
  )
}
