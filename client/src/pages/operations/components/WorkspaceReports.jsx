import { useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import WorkspacePage, { WorkspaceSearch } from '../../../components/WorkspacePage.jsx'
import { fmtWhen } from '../../../utils/date.js'
import { useOpsStore } from '../store/useOpsStore.js'
import { fmtDuration, isOngoing, sectorLabel } from '../utils/interventions.js'
import { countInRange, filterReports, opsWorkspaceDestination, patrollerLabel, RANGES, reportsSummary, sortedInRange } from '../utils/reports.js'
import ReportDetails from './ReportDetails.jsx'
import '../../admin/WorkspaceRecords.css'
import '../../admin/WorkspaceRequests.css'
import '../WorkspaceReports.css'

function ReportRow({ item, active, onOpen }) {
  const out = isOngoing(item)
  const pill = out ? 'Out now' : 'Back'
  const duration = out ? `${fmtDuration(item.startAt)} so far` : fmtDuration(item.startAt, item.endAt)
  const label = [`${item.activity}, ${item.location}`, sectorLabel(item), item.id, `Team leader ${item.teamLeader}`,
    `Out ${fmtWhen(item.startAt)}`, pill].join(', ')

  return (
    <li>
      <button type="button" className="workspace-row record-row" id={`workspace-row-${item.id}`}
        aria-label={label} aria-current={active || undefined} onClick={onOpen}>
        <span className="workspace-row-title record-copy">
          <strong className="record-title">{item.activity} · {item.location}</strong>
          <small className="record-meta">{sectorLabel(item)} · <span className="record-reference">{item.id}</span></small>
        </span>
        <span className="ops-reports-team record-copy">
          <span className="record-title">{item.teamLeader}</span>
          <small className="record-meta">{patrollerLabel(item)}</small>
        </span>
        <span className="workspace-row-due">
          <time dateTime={item.startAt}><span className="workspace-row-due-label">Out </span>{fmtWhen(item.startAt)}</time>
          <small className="record-meta">{duration}</small>
        </span>
        <span className={`status status--${out ? 'ongoing' : 'completed'}`}>{pill}</span>
      </button>
    </li>
  )
}

// `readOnly` is the Chief's view: no New report and no way to log a team back. The shell gate already
// keeps the Chief out of this view; this is the second line of defence.
export default function WorkspaceReports({ readOnly = false }) {
  const store = useOpsStore()
  const { interventions, sectors, activities, station } = store
  const [params, setParams] = useSearchParams()
  // Filters stay in local state; only the selected report is in the URL.
  const [range, setRange] = useState('all')
  const [sector, setSector] = useState('')
  const [activity, setActivity] = useState('')
  const [query, setQuery] = useState('')
  const [feedback, setFeedback] = useState('')
  const heading = useRef(null)
  const detailTitle = useId()

  const id = params.get('id')
  const selected = interventions.find((i) => i.id === id)
  const missing = Boolean(id) && !selected

  const filtered = filterReports(interventions, { sector, activity, query })
  const shown = sortedInRange(filtered, range)

  function select(next, keep = params) {
    const target = new URLSearchParams(keep)
    if (next) target.set('id', next)
    else target.delete('id')
    setFeedback('')
    setParams(target)
  }

  function closeDetails() {
    const closing = selected?.id
    select(null)
    requestAnimationFrame(() => {
      const target = (closing && document.getElementById(`workspace-row-${closing}`)) || heading.current
      target?.focus()
    })
  }

  function clearMissing() {
    select(null)
    heading.current?.focus()
  }

  async function logReturn(itemId, endAt, remarks) {
    await store.logOutIntervention(itemId, endAt, remarks)
    setFeedback(`Return recorded for ${itemId}.`)
  }

  return (
    <WorkspacePage
      title="Submitted reports"
      className="ops-reports"
      headingRef={heading}
      search={<WorkspaceSearch label="Search reports" value={query} onChange={setQuery} />}
      searchActive={Boolean(query.trim() || sector || activity)}
      actions={readOnly ? undefined : (
        <Link className="btn btn--primary workspace-toolbar-action" title="New report" to={opsWorkspaceDestination('/operations', params)}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" /> <span>New report</span>
        </Link>
      )}
      footer={<span className="workspace-count">{reportsSummary(shown)}</span>}
      feedback={feedback}
    >
      <div className="workspace-records">
        <section className="workspace-queue workspace-record-list" aria-label="Report queue">
          <div className="workspace-queue-tools">
            <div className="record-filters" role="group" aria-label="Date range">
              {RANGES.map((r) => (
                <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>
                  {r.label} <span>{countInRange(filtered, r.id)}</span>
                </button>
              ))}
            </div>
            <div className="ops-reports-selects">
              <select className="select" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
                <option value="">All sectors</option>
                {sectors.map((s) => <option key={s} value={s}>Sector {s}</option>)}
              </select>
              <select className="select" value={activity} onChange={(e) => setActivity(e.target.value)} aria-label="Activity">
                <option value="">All activities</option>
                {activities.filter((a) => a !== 'Other').map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
          </div>

          {missing && (
            <p className="workspace-notice" role="alert">
              <span>Report not found. It may have been removed.</span>
              <button type="button" className="btn btn--ghost" onClick={clearMissing}>Clear</button>
            </p>
          )}
          <div className="record-columns" aria-hidden="true">
            <span>Report</span><span>Team</span><span>Time out</span><span>Status</span>
          </div>
          <div className="record-list-scroll">
            {shown.length ? (
              <ul className="record-list" aria-label="Matching reports">
                {shown.map((i) => (
                  <ReportRow key={i.id} item={i} active={i.id === selected?.id} onOpen={() => select(i.id)} />
                ))}
              </ul>
            ) : (
              <div className="workspace-empty">
                <h2>{range === 'out' && !query.trim() && !sector && !activity ? 'No team is out right now.' : 'No reports match.'}</h2>
                <p>{range === 'out' ? 'Every team has logged its return.' : 'Try another range, sector, activity or search.'}</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {selected && (
        // The dialog styles hang off .ops-workspace; the wrapper adds no box of its own.
        <div className="ops-workspace ops-reports-dialog">
          <ReportDetails id={detailTitle} item={selected} station={station} onReturn={readOnly ? undefined : logReturn}
            onClose={closeDetails} workspace />
        </div>
      )}
    </WorkspacePage>
  )
}
