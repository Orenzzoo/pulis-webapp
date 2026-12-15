import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronRight, History, PanelRight, X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import WorkspacePage from '../../../components/WorkspacePage.jsx'
import { useSession } from '../../../session/useSession.js'
import { displayName } from '../../../utils/account.js'
import { pageWorkspaceDestination } from '../../../utils/workspaceNavigation.js'
import { usePcrStore } from '../store/usePcrStore.js'
import {
  activitiesLabel, blankReport, formToReport, isDraftEmpty, longDate, reportText,
} from '../utils/reports.js'
import { useDraftGuard } from '../utils/useDraftGuard.js'
import { useDialogFocusReturn, withId } from '../utils/workspaceFocus.js'
import DiscardDraftDialog from './DiscardDraftDialog.jsx'
import ReportDetails from './ReportDetails.jsx'
import WorkspaceReportForm from './WorkspaceReportForm.jsx'
import '../../operations/Interventions.css'
import '../../operations/WorkspaceOperations.css'
import '../WorkspacePcr.css'

const recentId = (id) => `pcr-recent-${id}`

function jumpTo(heading, section) {
  heading?.focus({ preventScroll: true })
  heading?.closest(section)?.scrollIntoView({ block: 'start', inline: 'nearest' })
}

// Workspace version of the daily report page. The draft and what it started from live here so the
// layout-switch guard can tell an untouched form from one worth keeping.
export default function WorkspaceDailyReport() {
  const store = usePcrStore()
  const { reports, activityTypes, roster, station } = store
  const { account } = useSession()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [initial] = useState(() => blankReport(displayName(account), reports[0]?.notedBy ?? ''))
  const [form, setForm] = useState(initial)
  const [start, setStart] = useState(initial)
  const [sent, setSent] = useState(null) // the report just submitted
  const heading = useRef(null)
  const previewHeading = useRef(null)
  const recentHeading = useRef(null)
  const confirmation = useRef(null)
  const dismissed = useRef(false)
  const { pending, keep } = useDraftGuard({ form, start, heading })

  const id = params.get('id')
  const selected = reports.find((r) => r.id === id)
  const missing = Boolean(id) && !selected
  const recent = [...reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)

  useDialogFocusReturn(id, recentId, heading)

  async function submit(report) {
    setSent(await store.submitReport(report))
  }

  // Any edit to the new draft retires the confirmation for good.
  function change(next) {
    setForm(next)
    setSent(null)
  }

  function reset(report) {
    setForm(report)
    setStart(report)
  }

  // Moves focus to the confirmation once it is on screen.
  useEffect(() => {
    if (sent) confirmation.current?.focus()
  }, [sent])

  useEffect(() => {
    if (sent || !dismissed.current) return
    dismissed.current = false
    previewHeading.current?.focus()
  }, [sent])

  const shortcuts = (
    <>
      <button type="button" className="btn btn--ghost"
        onClick={() => jumpTo(previewHeading.current ?? confirmation.current, 'section')}>
        <PanelRight size={16} aria-hidden="true" /> Draft preview
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => jumpTo(recentHeading.current, '.teamlist')}>
        <History size={16} aria-hidden="true" /> Recent reports
      </button>
    </>
  )

  return (
    <WorkspacePage title="Daily report" className="ops-page pcr-page" headingRef={heading} scroll
      actions={<div className="ops-toolbar-shortcuts">{shortcuts}</div>}>
      <div className="ops-workspace pcr-workspace">
        <div className="ops__grid">
          <div className="ops__main">
            <nav className="ops-section-nav" aria-label="Report sections">{shortcuts}</nav>
            {missing && (
              <p className="pcr-notice" role="alert">
                <span>Report not found. It may have been removed.</span>
                <button type="button" className="btn btn--ghost" onClick={() => setParams(withId(params, null))}>Clear</button>
              </p>
            )}
            <WorkspaceReportForm value={form} onChange={change} types={activityTypes} roster={roster}
              onSubmit={submit} onReset={reset} />
          </div>

          <aside className="ops__side">
            {sent ? (
              <section className="card ops__done">
                <header>
                  <CheckCircle2 size={20} aria-hidden="true" />
                  <div role="status">
                    <h2 ref={confirmation} tabIndex={-1}>Report submitted</h2>
                    <small>{sent.id} · {longDate(sent.date)} · {activitiesLabel(sent.activities.length)}</small>
                  </div>
                  <button type="button" className="modal__close" aria-label="Dismiss confirmation" onClick={() => {
                    dismissed.current = true
                    setSent(null)
                  }}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </header>
                <MessageBox title="Daily report" text={reportText(sent, station)} workspace />
              </section>
            ) : (
              <MessageBox title="Draft report preview" text={reportText(formToReport(form), station)} workspace draft
                headingRef={previewHeading} hint="Submit the report to save it."
                placeholder={isDraftEmpty(form) ? 'The report appears here once you fill in an activity.' : undefined} />
            )}

            <section className="card teamlist">
              <header className="card__head teamlist__head">
                <h3 className="card__title" ref={recentHeading} tabIndex={-1}>
                  Recent reports
                  <span className="card__count">{reports.length}</span>
                </h3>
                <Link className="card__link" to={pageWorkspaceDestination('/pcr/reports', params)}>
                  View all submitted reports <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </header>
              {recent.length === 0 ? (
                <p className="teamlist__empty">No reports yet.</p>
              ) : (
                <ul>
                  {recent.map((r) => (
                    <li key={r.id}>
                      <button type="button" id={recentId(r.id)} onClick={() => setParams(withId(params, r.id))}>
                        <span className="teamlist__main">
                          <strong>{longDate(r.date)}</strong>
                          <small>{r.activities.map((a) => a.type).join(', ')}</small>
                          <small>{r.id} · {r.preparedBy}</small>
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>

        {selected && <ReportDetails report={selected} station={station} onClose={() => setParams(withId(params, null))} />}
        {pending && <DiscardDraftDialog workspace onKeep={keep} onDiscard={() => navigate(pending.to)} />}
      </div>
    </WorkspacePage>
  )
}
