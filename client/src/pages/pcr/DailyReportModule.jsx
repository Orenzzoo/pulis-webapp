import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ChevronRight, CircleDashed, X } from 'lucide-react'
import MessageBox from '../../components/MessageBox.jsx'
import { PageHead } from '../../components/records/RecordParts.jsx'
import ReportForm from './components/ReportForm.jsx'
import { usePcrStore } from './store/usePcrStore.js'
import { useSession } from '../../session/useSession.js'
import { displayName } from '../../utils/account.js'
import { todayInput } from '../../utils/date.js'
import { usePendingAction } from '../../utils/usePendingAction.js'
import { activitiesLabel, blankReport, formToReport, isDraftEmpty, longDate, reportText } from './utils/reports.js'
import { draftFor, freshDraft, isDirty, markAnnounced, markSubmitted, readDraft, saveDraft, submitLockKey, subscribeDraft } from './utils/pcrDraft.js'
import { reportOnDate } from './utils/pcrView.js'
import { revealConfirmation } from './utils/revealConfirmation.js'
import '../../styles/record-module.css'
import './PcrModule.css'

// Concept B Daily report: the form beside the exact group-chat preview. The draft belongs to the
// account and the tab (utils/pcrDraft.js), so other pages can be visited without losing it.
// Copy is offered only for a submitted report. On a phone the form and the preview are two panes.
export default function DailyReportModule() {
  const store = usePcrStore()
  const { reports, activityTypes, roster, station, loading = false } = store
  const { account } = useSession()
  const owner = account?.id ?? account?.username ?? 'me'
  const name = displayName(account)
  const stored = draftFor(useSyncExternalStore(subscribeDraft, readDraft, readDraft), owner)
  const [fallback] = useState(() => freshDraft(blankReport(name, reports[0]?.notedBy ?? '')))
  const draft = stored ?? fallback
  const dirty = isDirty(draft)
  const submit = usePendingAction(submitLockKey(owner))
  const [pane, setPane] = useState('write')
  // A submitted report not yet shown: on a phone the Preview pane opens first (during this render,
  // so it is visible before the effect below moves focus into it).
  const reveal = Boolean(draft.sent && !draft.announced)
  if (reveal && pane !== 'preview') setPane('preview')
  const confirmation = useRef(null)
  const previewHeading = useRef(null)

  // Always from the stored draft, never this render's copy: adding a name saves the list and then
  // empties the name box in the same click. Any edit to the form retires the confirmation.
  const change = useCallback((fn) => {
    const current = draftFor(readDraft(), owner) ?? fallback
    const next = fn(current)
    saveDraft(owner, next.form !== current.form && next.sent ? { ...next, sent: null } : next)
  }, [owner, fallback])

  // An untouched draft follows the calendar and picks up the last noting officer once reports load.
  const lastNotedBy = reports[0]?.notedBy ?? ''
  useEffect(() => {
    if (dirty || submit.busy) return
    const today = todayInput()
    const notedBy = draft.start.notedBy || lastNotedBy
    if (draft.form.date === today && draft.start.notedBy === notedBy) return
    saveDraft(owner, freshDraft(blankReport(draft.form.preparedBy || name, notedBy), draft.sent, draft.nextKey, draft.announced))
  }, [dirty, submit.busy, draft, lastNotedBy, owner, name])

  // A report that was just submitted, here or while the user was on another page (also when they
  // come back with the browser's Back button): once its confirmation is on screen, it takes focus
  // and is scrolled clear of the sticky bars, once. revealConfirmation.js explains the timing.
  useEffect(() => {
    if (!reveal || !confirmation.current) return
    return revealConfirmation(confirmation.current, () => markAnnounced(owner))
  }, [reveal, owner])

  async function send(report) {
    await submit.run('submit', async () => {
      const saved = await store.submitReport(report)
      markSubmitted(owner, saved, blankReport(report.preparedBy, report.notedBy))
    })
  }

  function clear() {
    submit.clearError()
    change((d) => freshDraft(blankReport(d.form.preparedBy, d.form.notedBy), null, d.nextKey))
  }

  function dismiss() {
    change((d) => ({ ...d, sent: null }))
    previewHeading.current?.focus()
  }

  const today = reportOnDate(reports, todayInput())
  const recent = [...reports].sort((a, b) => b.date.localeCompare(a.date) || (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '')).slice(0, 5)
  const sent = draft.sent

  return (
    <main className="pcrx" data-pane={pane}>
      <div className="pcrx__wrap">
        <PageHead title="Daily report"
          intro="List what the team did today. PULIS writes the group-chat report; copy it once the report is submitted.">
          <span className={`pcrx-today${today ? ' is-done' : ''}`} role="status">
            {today ? <CheckCircle2 size={15} aria-hidden="true" /> : <CircleDashed size={15} aria-hidden="true" />}
            {loading ? 'Checking today’s report…' : today ? `Today’s report submitted · ${today.id}` : 'Today’s report not submitted yet'}
          </span>
        </PageHead>

        <div className="segmented pcrx-panes" role="group" aria-label="Show">
          <button type="button" className={pane === 'write' ? 'is-active' : ''} aria-pressed={pane === 'write'} onClick={() => setPane('write')}>Write</button>
          <button type="button" className={pane === 'preview' ? 'is-active' : ''} aria-pressed={pane === 'preview'} onClick={() => setPane('preview')}>
            {sent ? 'Submitted report' : 'Preview'}
          </button>
        </div>

        <div className="pcrx__grid">
          <div className="pcrx__main">
            <ReportForm draft={draft} change={change} types={activityTypes} roster={roster} reports={reports}
              busy={Boolean(submit.busy)} error={submit.error} dirty={dirty} onSubmit={send} onClear={clear} onEdit={submit.clearError} />
          </div>

          <aside className="pcrx__side" aria-label="Report preview and recent reports">
            {sent && (
              <section className="card pcrx-done" aria-labelledby="pcrx-done-title">
                <header>
                  <CheckCircle2 size={20} aria-hidden="true" />
                  <div>
                    <h2 id="pcrx-done-title" ref={confirmation} tabIndex={-1}>Report submitted</h2>
                    <small>{sent.id} · {longDate(sent.date)} · {activitiesLabel(sent.activities.length)}</small>
                    <p>Copy it into the group chat.</p>
                    {sent.refreshFailed && (
                      <p className="pcrx-done__warn" role="status">
                        The report list couldn’t refresh, so this report may not show in Recent or Submitted reports yet.
                        It is saved: don’t submit it again.
                      </p>
                    )}
                  </div>
                  <button type="button" className="modal__close" aria-label="Dismiss confirmation" onClick={dismiss}>
                    <X size={18} aria-hidden="true" />
                  </button>
                </header>
                <MessageBox title="Daily report" text={reportText(sent, station)} workspace />
              </section>
            )}

            <MessageBox title="Group-chat preview" text={reportText(formToReport(draft.form), station)} workspace draft
              copyable={false} headingRef={previewHeading} hint="Exactly what will be posted. Copy it after you submit."
              placeholder={isDraftEmpty(draft.form) ? 'The report appears here once you fill in an activity.' : undefined} />

            <section className="card pcrx-recent" aria-labelledby="pcrx-recent-title">
              <header>
                <h2 id="pcrx-recent-title">Recent reports <span className="pcrx-count">{reports.length}</span></h2>
                <Link to="/pcr/reports">View all <ArrowRight size={14} aria-hidden="true" /></Link>
              </header>
              {recent.length === 0 ? (
                <p className="pcrx-recent__empty">{loading ? 'Loading reports…' : 'No reports submitted yet.'}</p>
              ) : (
                <ul>
                  {recent.map((r) => (
                    <li key={r.id}>
                      <Link to={`/pcr/reports?id=${encodeURIComponent(r.id)}`}>
                        <span>
                          <strong>{longDate(r.date)}</strong>
                          <small>{r.activities.map((a) => a.type).join(', ')}</small>
                          <small>{r.id} · {r.preparedBy}</small>
                        </span>
                        <ChevronRight size={16} aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      </div>
    </main>
  )
}
