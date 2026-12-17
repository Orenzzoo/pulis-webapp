import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardList, Plus, Search } from 'lucide-react'
import ReportModal from './components/ReportModal.jsx'
import { usePcrStore } from './store/usePcrStore.js'
import { fmtWhen } from '../../utils/date.js'
import { longDate, matchesReportSearch, reportInRange } from './utils/reports.js'
import './Pcr.css'

const RANGES = [
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All' },
]

// `readOnly` is the Chief's view: no "New report" button and nothing that changes a report.
export default function ReportsPage({ readOnly = false }) {
  const { reports, activityTypes, station, loading = false } = usePcrStore()
  const [params, setParams] = useSearchParams()
  const [range, setRange] = useState('all')
  const [type, setType] = useState('')
  const [query, setQuery] = useState('')

  const selected = reports.find((r) => r.id === params.get('id'))

  const filtered = reports.filter(
    (r) => (!type || r.activities.some((a) => a.type === type)) && matchesReportSearch(r, query),
  )
  const count = (id) => filtered.filter((r) => reportInRange(r, id)).length
  // Newest report date first; same date, latest submitted first.
  const shown = filtered
    .filter((r) => reportInRange(r, range))
    .sort((a, b) => b.date.localeCompare(a.date) || b.submittedAt.localeCompare(a.submittedAt))
  const activityCount = shown.reduce((n, r) => n + r.activities.length, 0)

  return (
    <main className="requests">
      <header className="page-head requests__head">
        <div>
          <h1>Submitted reports</h1>
          <p>{readOnly ? 'Every daily activity report the PCR Dept has sent. View only.' : 'Every daily activity report the PCR Dept has sent. Open one to copy it again.'}</p>
        </div>
        {!readOnly && (
          <Link className="btn btn--primary" to="/pcr">
            <Plus size={16} /> New report
          </Link>
        )}
      </header>

      <section className="card requests__main">
        <div className="toolbar">
          <nav className="segmented" aria-label="Date range">
            {RANGES.map((r) => (
              <button key={r.id} className={range === r.id ? 'is-active' : ''} onClick={() => setRange(r.id)}>
                {r.label}
                <span>{loading ? '—' : count(r.id)}</span>
              </button>
            ))}
          </nav>
          <div className="toolbar__filters">
            <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Activity type">
              <option value="">All activity types</option>
              {activityTypes.filter((t) => t !== 'Other').map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <label className="search">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search topic, venue, name"
                aria-label="Search reports"
              />
            </label>
          </div>
        </div>

        {loading && reports.length === 0 ? (
          <div className="empty">
            <ClipboardList size={28} />
            <p>Loading reports…</p>
          </div>
        ) : shown.length === 0 ? (
          <div className="empty">
            <ClipboardList size={28} />
            <p>No reports match.</p>
          </div>
        ) : (
          <>
            <div className="reqtable pcrtable" role="table" aria-label="Submitted reports">
              <div className="reqtable__head" role="row">
                <span role="columnheader">Report date</span>
                <span role="columnheader">Activities</span>
                <span role="columnheader">Prepared by</span>
                <span role="columnheader">Submitted</span>
              </div>
              {shown.map((r) => (
                <button
                  key={r.id}
                  role="row"
                  className={`reqtable__row ${r.id === selected?.id ? 'is-selected' : ''}`}
                  onClick={() => setParams({ id: r.id })}
                >
                  <span className="reqtable__main" role="cell">
                    <strong>{longDate(r.date)}</strong>
                    <small>{r.id}</small>
                  </span>
                  <span className="reqtable__dept" role="cell">
                    {r.activities.length} activit{r.activities.length === 1 ? 'y' : 'ies'}
                    <small>{r.activities.map((a) => a.topic || a.type).join(' · ')}</small>
                  </span>
                  <span className="reqtable__dept" role="cell">
                    {r.preparedBy}
                    {r.notedBy && <small>Noted by {r.notedBy}</small>}
                  </span>
                  <span className="reqtable__due" role="cell">
                    {fmtWhen(r.submittedAt)}
                  </span>
                </button>
              ))}
            </div>
            <p className="reqtable__foot">
              {shown.length} report{shown.length === 1 ? '' : 's'}, {activityCount} activit{activityCount === 1 ? 'y' : 'ies'}
            </p>
          </>
        )}
      </section>

      {selected && <ReportModal report={selected} station={station} onClose={() => setParams({})} />}
    </main>
  )
}
