import { useContext, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronRight, X } from 'lucide-react'
import DailyReportForm from './components/DailyReportForm.jsx'
import ReportModal from './components/ReportModal.jsx'
import MessageBox from '../../components/MessageBox.jsx'
import { usePcrStore } from './store/usePcrStore.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { blankReport, formToReport, isDraftEmpty, longDate, reportText } from './utils/reports.js'
import { useDraftGuard } from './utils/useDraftGuard.js'
import DiscardDraftDialog from './components/DiscardDraftDialog.jsx'
import WorkspaceDailyReport from './components/WorkspaceDailyReport.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import { WorkspaceShellContext } from '../../components/workspaceShellContext.js'
import { showsWorkspace } from '../../utils/workspaceNavigation.js'
import './Pcr.css'

export default function DailyReportPage() {
  const shell = useContext(WorkspaceShellContext)
  const [params] = useSearchParams()
  return showsWorkspace({ shell, params }) ? <WorkspaceDailyReport /> : <ClassicDailyReport />
}

function ClassicDailyReport() {
  const store = usePcrStore()
  const { reports, activityTypes, roster, station } = store
  const { account } = useSession()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [initial] = useState(() => blankReport(displayName(account), reports[0]?.notedBy ?? ''))
  const [form, setForm] = useState(initial)
  const [start, setStart] = useState(initial) // what the form started with, for the layout-switch guard
  const heading = useRef(null)
  const { pending, keep } = useDraftGuard({ form, start, heading })
  const [sent, setSent] = useState(null) // the report just submitted, for the success banner

  const selected = reports.find((r) => r.id === params.get('id'))
  const recent = [...reports].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)

  // The form's Clear passes a whole report; every other edit passes an updater function.
  function change(next) {
    setForm(next)
    if (typeof next !== 'function') setStart(next)
  }

  async function submit(report) {
    const blank = blankReport(report.preparedBy, report.notedBy)
    setSent(await store.submitReport(report))
    setForm(blank)
    setStart(blank)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <main className="ops">
      <header className="page-head">
        <div>
          <h1 ref={heading} tabIndex={-1}>PCR daily activity report</h1>
          <p>List what the team did today. PULIS writes the report; copy it into the group chat.</p>
        </div>
        <div className="page-head__actions"><WorkspaceViewLink toWorkspace /></div>
      </header>

      <div className="ops__grid">
        <div className="ops__main">
          {sent && (
            <section className="card ops__done" role="status">
              <header>
                <CheckCircle2 size={20} />
                <div>
                  <strong>{sent.id} submitted: {longDate(sent.date)}, {sent.activities.length} activit{sent.activities.length === 1 ? 'y' : 'ies'}</strong>
                  <small>Copy the report below into the group chat.</small>
                </div>
                <button className="modal__close" onClick={() => setSent(null)} aria-label="Dismiss">
                  <X size={18} />
                </button>
              </header>
              <MessageBox title="Daily report" text={reportText(sent, station)} />
            </section>
          )}

          <DailyReportForm value={form} onChange={change} types={activityTypes} roster={roster} onSubmit={submit} />
        </div>

        <aside className="ops__side">
          <MessageBox title="Group-chat preview" text={reportText(formToReport(form), station)}
            placeholder={isDraftEmpty(form) ? 'The report appears here once you fill in an activity.' : undefined} />

          <section className="card teamlist">
            <header className="card__head teamlist__head">
              <h2 className="card__title">
                Recent reports
                <span className="card__count">{reports.length}</span>
              </h2>
              <Link className="card__link" to="/pcr/reports">
                View all <ArrowRight size={14} />
              </Link>
            </header>
            {recent.length === 0 ? (
              <p className="teamlist__empty">No reports submitted yet.</p>
            ) : (
              <ul>
                {recent.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => setParams({ id: r.id })}>
                      <span className="teamlist__main">
                        <strong>{longDate(r.date)}</strong>
                        <small>{r.activities.map((a) => a.type).join(', ')}</small>
                        <small>{r.id} · {r.preparedBy}</small>
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>

      {selected && <ReportModal report={selected} station={station} onClose={() => setParams({})} />}
      {pending && <DiscardDraftDialog onKeep={keep} onDiscard={() => navigate(pending.to)} />}
    </main>
  )
}
