import { useContext, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Search, Siren } from 'lucide-react'
import InterventionModal from './components/InterventionModal.jsx'
import { useOpsStore } from './store/useOpsStore.js'
import { fmtWhen } from '../../utils/date.js'
import { fmtDuration, isOngoing, sectorLabel } from './utils/interventions.js'
import { countInRange, filterReports, patrollerLabel, RANGES, sortedInRange } from './utils/reports.js'
import { showsWorkspace } from '../../utils/workspaceNavigation.js'
import WorkspaceReports from './components/WorkspaceReports.jsx'
import { WorkspaceShellContext } from '../../components/workspaceShellContext.js'
import './Interventions.css'

// `readOnly` is the Chief's view: no "New report" button and nothing that changes a report.
// The workspace view needs the Operations workspace shell; without it (e.g. the Chief's layout)
// `?layout=workspace` is ignored, so the URL can't swap in a view with editing controls.
export default function ReportsPage({ readOnly = false }) {
  const shell = useContext(WorkspaceShellContext)
  const [params] = useSearchParams()
  return showsWorkspace({ shell, params })
    ? <WorkspaceReports readOnly={readOnly} />
    : <ClassicReports readOnly={readOnly} />
}

function ClassicReports({ readOnly }) {
  const store = useOpsStore()
  const { interventions, sectors, activities, station } = store
  const [params, setParams] = useSearchParams()
  const [range, setRange] = useState('all')
  const [sector, setSector] = useState('')
  const [activity, setActivity] = useState('')
  const [query, setQuery] = useState('')

  // Merge into the current query so unrelated parameters survive.
  function select(id) {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next)
  }

  const selected = interventions.find((i) => i.id === params.get('id'))

  const filtered = filterReports(interventions, { sector, activity, query })
  const count = (id) => countInRange(filtered, id)
  const shown = sortedInRange(filtered, range)

  return (
    <main className="requests">
      <header className="page-head requests__head">
        <div>
          <h1>Submitted reports</h1>
          <p>{readOnly ? 'Every intervention Operations has logged. Open one to see the team and its reports. View only.' : 'Every intervention Operations has logged. Open one to log the team out or copy its reports again.'}</p>
        </div>
        {!readOnly && (
          <Link className="btn btn--primary" to="/operations">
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
            <select className="select" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
              <option value="">All sectors</option>
              {sectors.map((s) => (
                <option key={s} value={s}>Sector {s}</option>
              ))}
            </select>
            <select className="select" value={activity} onChange={(e) => setActivity(e.target.value)} aria-label="Activity">
              <option value="">All activities</option>
              {activities.filter((a) => a !== 'Other').map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <label className="search">
              <Search size={16} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search place, name, mobile unit"
                aria-label="Search reports"
              />
            </label>
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="empty">
            <Siren size={28} />
            <p>{range === 'out' ? 'No team is out right now.' : 'No reports match.'}</p>
          </div>
        ) : (
          <>
            <div className="reqtable" role="table" aria-label="Submitted intervention reports">
              <div className="reqtable__head" role="row">
                <span role="columnheader">Activity</span>
                <span role="columnheader">Team</span>
                <span role="columnheader">Time out</span>
                <span role="columnheader">Status</span>
              </div>
              {shown.map((i) => (
                <button
                  key={i.id}
                  role="row"
                  className={`reqtable__row ${i.id === selected?.id ? 'is-selected' : ''}`}
                  onClick={() => select(i.id)}
                >
                  <span className="reqtable__main" role="cell">
                    <strong>{i.activity} · {i.location}</strong>
                    <small>
                      <span className="tag tag--neutral">{sectorLabel(i)}</span>
                      {i.id}
                    </small>
                  </span>
                  <span className="reqtable__dept" role="cell">
                    {i.teamLeader}
                    <small>
                      {patrollerLabel(i)}
                    </small>
                  </span>
                  <span className="reqtable__due" role="cell">
                    {fmtWhen(i.startAt)}
                    <small>{isOngoing(i) ? `${fmtDuration(i.startAt)} so far` : fmtDuration(i.startAt, i.endAt)}</small>
                  </span>
                  <span role="cell">
                    <span className={`status status--${isOngoing(i) ? 'ongoing' : 'completed'}`}>
                      {isOngoing(i) ? 'Out now' : 'Back'}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="reqtable__foot">
              {shown.length} report{shown.length === 1 ? '' : 's'}
              {shown.some(isOngoing) && `, ${shown.filter(isOngoing).length} team${shown.filter(isOngoing).length === 1 ? '' : 's'} still out`}
            </p>
          </>
        )}
      </section>

      {selected && (
        <InterventionModal
          item={selected}
          station={station}
          onLogOut={readOnly ? undefined : (endAt, remarks) => store.logOutIntervention(selected.id, endAt, remarks)}
          onClose={() => select(null)}
        />
      )}
    </main>
  )
}
