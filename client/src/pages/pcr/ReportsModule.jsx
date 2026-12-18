import { useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ClipboardList, PenLine, Plus } from 'lucide-react'
import RecordLayout from '../../components/records/RecordLayout.jsx'
import { EmptyList, PageHead, RecordToolbar, SectionTabs } from '../../components/records/RecordParts.jsx'
import ReportInspector from './components/ReportInspector.jsx'
import ReportRows from './components/ReportRows.jsx'
import { usePcrStore } from './store/usePcrStore.js'
import { useSession } from '../../session/useSession.js'
import { countInRange, filterReports, RANGES, reportsSummary, sortedInRange } from './utils/reports.js'
import { draftFor, isDirty, readDraft, subscribeDraft } from './utils/pcrDraft.js'
import { pickRange, reportsSearch } from './utils/pcrView.js'
import '../../styles/record-module.css'
import './PcrModule.css'

// Concept B Submitted reports: every PCR daily report in a list, the selected one in the inspector
// with its activities and the exact group-chat text to copy again. `readOnly` is the Chief's view
// (/chief/pcr): same list and inspector, no New report. Nothing on this page changes a report.
// URL: ?range=week|month (All when absent), ?id=<report>. Every other parameter and the hash stay.
export default function ReportsModule({ readOnly = false }) {
  const { reports, activityTypes, station, loading = false } = usePcrStore()
  const { account } = useSession()
  const owner = account?.id ?? account?.username ?? 'me'
  const drafts = useSyncExternalStore(subscribeDraft, readDraft, readDraft)
  const drafting = !readOnly && isDirty(draftFor(drafts, owner))
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [type, setType] = useState('')
  const [query, setQuery] = useState('')

  const range = pickRange(params.get('range'))
  const id = params.get('id')
  const selected = reports.find((r) => r.id === id) ?? null
  // A link to a report that isn't there: say so, unless the reports are still loading.
  const missing = Boolean(id) && !selected && !loading

  const filtered = useMemo(() => filterReports(reports, { type, query }), [reports, type, query])
  const shown = sortedInRange(filtered, range)
  const filtering = range !== 'all' || Boolean(type) || Boolean(query.trim())
  const tabs = RANGES.map((r) => ({ ...r, count: loading ? '—' : countInRange(filtered, r.id) }))

  // Only this page's own parameters change; Back and a reload land on the same list and report.
  const go = useCallback((next = {}) => {
    const search = reportsSearch(params, { range, id: selected?.id ?? null, ...next })
    navigate({ pathname: location.pathname, search, hash: location.hash })
  }, [params, range, selected, navigate, location.pathname, location.hash])
  const close = useCallback(() => go({ id: null }), [go])

  function clearFilters() {
    setType('')
    setQuery('')
    go({ range: 'all', id: null })
  }

  const head = (
    <PageHead
      title={readOnly ? 'PCR reports' : 'Submitted reports'}
      intro={readOnly
        ? 'Every daily activity report the PCR Dept has submitted. View only.'
        : 'Every daily activity report the PCR Dept has submitted. Open one to copy its group-chat text again.'}
    >
      {readOnly ? <span className="tag tag--neutral">View only</span> : (
        <Link className="btn btn--primary" to="/pcr">
          {drafting ? <PenLine size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
          {drafting ? 'Continue draft' : 'New report'}
        </Link>
      )}
    </PageHead>
  )

  const banner = missing && (
    <p className="pcrx-missing" role="alert">
      <span>Report {id} was not found. It may have been removed, or the link is wrong.</span>
      <button type="button" className="btn btn--ghost btn--sm" onClick={close}>Dismiss</button>
    </p>
  )

  let list
  if (loading && reports.length === 0) list = <EmptyList Icon={ClipboardList}>Loading reports…</EmptyList>
  else if (reports.length === 0) list = <EmptyList Icon={ClipboardList}>No reports submitted yet.</EmptyList>
  else if (shown.length === 0) {
    list = (
      <div className="pcrx-nomatch">
        <EmptyList Icon={ClipboardList}>No reports match. Try another range, activity type or search.</EmptyList>
        {filtering && <button type="button" className="btn btn--ghost" onClick={clearFilters}>Clear filters</button>}
      </div>
    )
  } else {
    list = (
      <>
        <ReportRows reports={shown} selectedId={selected?.id} onSelect={(next) => go({ id: next })}
          label={RANGES.find((r) => r.id === range).label} />
        <p className="pcrx-foot">{reportsSummary(shown)}</p>
      </>
    )
  }

  return (
    <RecordLayout
      className="pcrx-reports"
      head={head}
      banner={banner}
      inspector={selected && <ReportInspector key={selected.id} report={selected} station={station} onClose={close} />}
      selectedId={selected?.id ?? null}
      onClose={close}
      listLabel="Submitted reports"
      empty={<><strong>No report selected</strong>Choose a report to see its activities and copy its group-chat text.</>}
    >
      <SectionTabs label="Which reports" tabs={tabs} active={range} onChange={(next) => go({ range: next })} />
      <RecordToolbar query={query} onQuery={setQuery} placeholder="Search reports" searchLabel="Search reports">
        <select className="recmod__scope" value={type} onChange={(e) => setType(e.target.value)} aria-label="Activity type">
          <option value="">All activity types</option>
          {activityTypes.filter((t) => t !== 'Other').map((t) => <option key={t}>{t}</option>)}
        </select>
      </RecordToolbar>
      {list}
    </RecordLayout>
  )
}
