import { useContext, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ClipboardList, Plus, Search } from 'lucide-react'
import ReportModal from './components/ReportModal.jsx'
import { usePcrStore } from './store/usePcrStore.js'
import { fmtWhen } from '../../utils/date.js'
import { activitiesLabel, countInRange, filterReports, longDate, RANGES, reportsSummary, sortedInRange } from './utils/reports.js'
import { showsWorkspace } from '../../utils/workspaceNavigation.js'
import { WorkspaceShellContext } from '../../components/workspaceShellContext.js'
import WorkspaceReports from './components/WorkspaceReports.jsx'
import './Pcr.css'

// `readOnly` is the Chief's view: no "New report" button and nothing that changes a report.
// The workspace view needs the PCR workspace shell; without it (the Chief's layout) `?layout=workspace`
// is ignored and the Classic page shows.
export default function ReportsPage({ readOnly = false }) {
  const shell = useContext(WorkspaceShellContext)
  const [params] = useSearchParams()
  return showsWorkspace({ shell, params })
    ? <WorkspaceReports readOnly={readOnly} />
    : <ClassicReports readOnly={readOnly} />
}

function ClassicReports({ readOnly }) {
  const { reports, activityTypes, station } = usePcrStore()
  const [params, setParams] = useSearchParams()
  const [range, setRange] = useState('all')
  const [type, setType] = useState('')
  const [query, setQuery] = useState('')

  const selected = reports.find((r) => r.id === params.get('id'))

  const filtered = filterReports(reports, { type, query })
  const count = (id) => countInRange(filtered, id)
  const shown = sortedInRange(filtered, range)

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
                <span>{count(r.id)}</span>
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

        {shown.length === 0 ? (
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
                    {activitiesLabel(r.activities.length)}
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
            <p className="reqtable__foot">{reportsSummary(shown)}</p>
          </>
        )}
      </section>

      {selected && <ReportModal report={selected} station={station} onClose={() => setParams({})} />}
    </main>
  )
}
