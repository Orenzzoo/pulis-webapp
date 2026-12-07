import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import WorkspacePage, { WorkspaceSearch } from '../../../components/WorkspacePage.jsx'
import { fmtWhen } from '../../../utils/date.js'
import { pageWorkspaceDestination } from '../../../utils/workspaceNavigation.js'
import { usePcrStore } from '../store/usePcrStore.js'
import {
  activitiesLabel, countInRange, filterReports, longDate, RANGES, reportsSummary, sortedInRange,
} from '../utils/reports.js'
import { useDialogFocusReturn, withId } from '../utils/workspaceFocus.js'
import ReportDetails from './ReportDetails.jsx'
import '../../admin/WorkspaceRecords.css'
import '../../admin/WorkspaceRequests.css'
import '../WorkspacePcr.css'

const rowId = (id) => `pcr-row-${id}`

function ReportRow({ report: r, active, onOpen }) {
  const topics = r.activities.map((a) => a.topic || a.type).join(' · ')
  const label = [longDate(r.date), r.id, activitiesLabel(r.activities.length), `Prepared by ${r.preparedBy}`,
    `Submitted ${fmtWhen(r.submittedAt)}`].join(', ')

  return (
    <li>
      <button type="button" className="record-row pcr-row" id={rowId(r.id)} aria-label={label}
        aria-current={active || undefined} onClick={onOpen}>
        <span className="pcr-row-date record-copy">
          <strong className="record-title">{longDate(r.date)}</strong>
          <small className="record-meta"><span className="record-reference">{r.id}</span></small>
        </span>
        <span className="pcr-row-acts record-copy">
          <span className="record-title">{activitiesLabel(r.activities.length)}</span>
          <small className="record-meta">{topics}</small>
        </span>
        <span className="pcr-row-by record-copy">
          <span className="record-title">{r.preparedBy}</span>
          {r.notedBy && <small className="record-meta">Noted by {r.notedBy}</small>}
        </span>
        <span className="pcr-row-sent workspace-row-due">
          <time dateTime={r.submittedAt}><span className="workspace-row-due-label">Submitted </span>{fmtWhen(r.submittedAt)}</time>
        </span>
      </button>
    </li>
  )
}

// `readOnly` is the Chief's view. The shell gate already keeps the Chief out of this view; this is
// the second line of defence: no New report link, and nothing here edits a report anyway.
export default function WorkspaceReports({ readOnly = false }) {
  const { reports, activityTypes, station } = usePcrStore()
  const [params, setParams] = useSearchParams()
  // Filters stay in local state; only the selected report is in the URL.
  const [range, setRange] = useState('all')
  const [type, setType] = useState('')
  const [query, setQuery] = useState('')
  const heading = useRef(null)

  const id = params.get('id')
  const selected = reports.find((r) => r.id === id)
  const missing = Boolean(id) && !selected

  const filtered = filterReports(reports, { type, query })
  const shown = sortedInRange(filtered, range)
  const filtering = range !== 'all' || Boolean(type) || Boolean(query.trim())

  useDialogFocusReturn(id, rowId, heading)

  function clearFilters() {
    setRange('all')
    setType('')
    setQuery('')
    heading.current?.focus()
  }

  return (
    <WorkspacePage
      title="Submitted reports"
      className="pcr-reports"
      headingRef={heading}
      search={<WorkspaceSearch label="Search reports" value={query} onChange={setQuery} />}
      searchActive={Boolean(query.trim() || type)}
      actions={readOnly ? undefined : (
        <Link className="btn btn--primary workspace-toolbar-action" title="New report" to={pageWorkspaceDestination('/pcr', params)}>
          <Plus size={15} strokeWidth={1.8} aria-hidden="true" /> <span>New report</span>
        </Link>
      )}
      footer={<span className="workspace-count">{reportsSummary(shown)}</span>}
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
            <select className="select" value={type} onChange={(e) => setType(e.target.value)} aria-label="Activity type">
              <option value="">All activity types</option>
              {activityTypes.filter((t) => t !== 'Other').map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          {missing && (
            <p className="workspace-notice" role="alert">
              <span>Report not found. It may have been removed.</span>
              <button type="button" className="btn btn--ghost" onClick={() => setParams(withId(params, null))}>Clear</button>
            </p>
          )}
          <div className="record-columns" aria-hidden="true">
            <span>Report date</span><span>Activities</span><span>Prepared by</span><span>Submitted</span>
          </div>
          <div className="record-list-scroll">
            {shown.length ? (
              <ul className="record-list" aria-label="Matching reports">
                {shown.map((r) => (
                  <ReportRow key={r.id} report={r} active={r.id === selected?.id}
                    onOpen={() => setParams(withId(params, r.id))} />
                ))}
              </ul>
            ) : (
              <div className="workspace-empty">
                <h2>{reports.length ? 'No reports match.' : 'No reports yet.'}</h2>
                {reports.length > 0 && <p>Try another range, activity type or search.</p>}
                {reports.length > 0 && filtering && (
                  <button type="button" className="btn btn--ghost" onClick={clearFilters}>Clear filters</button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {selected && <ReportDetails report={selected} station={station} onClose={() => setParams(withId(params, null))} />}
    </WorkspacePage>
  )
}
