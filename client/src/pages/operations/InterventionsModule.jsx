import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { PenLine, Plus, Siren } from 'lucide-react'
import RecordLayout from '../../components/records/RecordLayout.jsx'
import { EmptyList, PageHead, RecordToolbar, SectionTabs } from '../../components/records/RecordParts.jsx'
import DepartureForm from './components/DepartureForm.jsx'
import InterventionInspector from './components/InterventionInspector.jsx'
import InterventionRows from './components/InterventionRows.jsx'
import { useOpsStore } from './store/useOpsStore.js'
import { useSession } from '../../session/useSession.js'
import { usePendingAction } from '../../utils/usePendingAction.js'
import { useNow } from './utils/useNow.js'
import { blankForm, sectorLabel } from './utils/interventions.js'
import { countInRange, filterReports, RANGES, reportsSummary, sortedInRange } from './utils/reports.js'
import { draftFor, isDraftDirty, markLogged, readDraft, saveDraft, saveLockKey, subscribeDraft, takeLogged } from './utils/departureDraft.js'
import { interventionsSearch, pickRange } from './utils/interventionsView.js'
import '../../styles/record-module.css'
import './Interventions.css'
import './InterventionsModule.css'

// Concept B Operations: every intervention in one list (teams out now first) with the team in the
// inspector, where Operations records its return and copies the group-chat reports. "Log
// departure" opens the report form in the same inspector, wider. `readOnly` is the Chief's view.
// URL: ?range=today|week|all (Out now when absent), ?id=<report>, ?new=1 (the form).
const FORM_ID = 'new-departure'

export default function InterventionsModule({ readOnly = false }) {
  const store = useOpsStore()
  const { interventions, sectors, activities, roster, station } = store
  const { account } = useSession()
  const owner = account?.id ?? account?.username ?? 'me'
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  // The line confirming a saved departure rides on that navigation, so any later click clears it.
  const feedback = location.state?.logged ?? ''
  const [sector, setSector] = useState('')
  const [activity, setActivity] = useState('')
  const [query, setQuery] = useState('')
  const now = useNow()

  const draft = draftFor(useSyncExternalStore(subscribeDraft, readDraft, readDraft), owner)
  const dirty = isDraftDirty(draft.form, draft.patrollerInput)
  const departure = usePendingAction(saveLockKey(owner))
  const composing = !readOnly && params.get('new') === '1'
  const selectedId = composing ? null : params.get('id')
  const selected = interventions.find((i) => i.id === selectedId) ?? null
  const range = pickRange(params.get('range'), selected)

  const filtered = useMemo(() => filterReports(interventions, { sector, activity, query }), [interventions, sector, activity, query])
  const shown = sortedInRange(filtered, range, now)
  // Out now lists the team that has been out longest first; the other tabs list newest first.
  const rows = range === 'out' ? [...shown].sort((a, b) => new Date(a.startAt) - new Date(b.startAt)) : shown
  const tabs = RANGES.map((r) => {
    const count = countInRange(filtered, r.id, now)
    return { ...r, count, alert: r.id === 'out' && count > 0 }
  })

  // Keeps the range in the URL, so Back and a reload land on the same list. Only this page's own
  // parameters change; anything else in the address (and the hash) stays as it was.
  const go = useCallback((next = {}, nextRange = range, options) => {
    const search = interventionsSearch(params, { ...next, range: nextRange })
    navigate({ pathname: location.pathname, search, hash: location.hash }, options)
  }, [range, params, navigate, location.pathname, location.hash])
  const close = useCallback(() => go(), [go])

  // A departure saved while this page was open, or while it was away, opens its team here.
  useEffect(() => {
    if (!draft.logged) return
    const item = takeLogged(owner)
    if (!item) return
    const logged = `Departure logged: ${item.id}, ${sectorLabel(item)}, ${item.activity}. Copy the log-in report into the group chat.`
    go({ id: item.id }, 'out', { replace: true, state: { logged } })
  }, [draft.logged, owner, go])

  // Opening the form starts it at the station's current date and time, unless something was typed.
  useEffect(() => {
    if (composing && !dirty && !departure.busy) {
      const commander = draft.form?.commander || interventions[0]?.commander || ''
      const fresh = blankForm(commander)
      if (!draft.form || draft.form.date !== fresh.date || draft.form.time !== fresh.time) saveDraft(owner, fresh, '')
    }
    // Only when the form opens, not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composing])

  const update = useCallback((patch) => {
    departure.clearError()
    const current = draftFor(readDraft(), owner)
    const base = current.form ?? blankForm(interventions[0]?.commander ?? '')
    saveDraft(owner, { ...base, ...patch }, current.patrollerInput)
  }, [departure, owner, interventions])

  // Reads the stored draft, not this render's copy: adding a patroller saves the list and then
  // empties the name box in the same click.
  const typePatroller = (text) => saveDraft(owner, draftFor(readDraft(), owner).form, text)

  function submit(report) {
    departure.run('log', async () => {
      const item = await store.logIntervention(report)
      markLogged(owner, item)
    })
  }

  const openForm = () => go({ compose: true })
  const select = (id) => go({ id })

  const inspector = composing ? (draft.form && (
    <DepartureForm form={draft.form} patrollerInput={draft.patrollerInput} update={update}
      onPatrollerInput={typePatroller}
      sectors={sectors} activities={activities} roster={roster} station={station} onAddSector={store.addSector}
      busy={Boolean(departure.busy)} error={departure.error} onSubmit={submit} onClose={close}
      onClear={() => {
        departure.clearError()
        saveDraft(owner, blankForm(draft.form.commander), '')
      }} />
  )) : selected && (
    <InterventionInspector key={selected.id} item={selected} station={station} now={now} readOnly={readOnly}
      onReturn={store.logOutIntervention} onClose={close} />
  )

  const head = (
    <PageHead
      title={readOnly ? 'Operations interventions' : 'Interventions'}
      intro={readOnly
        ? 'Every intervention Operations has logged, with the teams out right now first. View only.'
        : 'Teams out right now and every report. Log a departure when a team heads out, and record its return when it is back.'}
    >
      {readOnly ? <span className="tag tag--neutral">View only</span> : (
        // data-record-id: closing the form returns focus here, the way closing a team returns it to its row.
        <button type="button" className="btn btn--primary" onClick={openForm} aria-expanded={composing} data-record-id={FORM_ID}>
          {dirty ? <PenLine size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
          {departure.busy ? 'Logging departure…' : dirty ? 'Continue draft' : 'Log departure'}
        </button>
      )}
    </PageHead>
  )

  return (
    <RecordLayout
      className={composing ? 'opsx-composing' : 'opsx'}
      head={head}
      banner={feedback && <p className="recmod__feedback" role="status">{feedback}</p>}
      inspector={inspector || null}
      selectedId={composing ? FORM_ID : selected?.id ?? null}
      onClose={close}
      listLabel="Interventions"
      empty={<><strong>No team selected</strong>Choose a team to see its details and copy its reports.</>}
    >
      <SectionTabs label="Which reports" tabs={tabs} active={range} onChange={(id) => go({}, id)} />
      <RecordToolbar query={query} onQuery={setQuery} placeholder="Search place, name, mobile unit" searchLabel="Search interventions">
        <select className="recmod__scope" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
          <option value="">All sectors</option>
          {sectors.map((s) => <option key={s} value={s}>Sector {s}</option>)}
        </select>
        <select className="recmod__scope" value={activity} onChange={(e) => setActivity(e.target.value)} aria-label="Activity">
          <option value="">All activities</option>
          {activities.filter((a) => a !== 'Other').map((a) => <option key={a}>{a}</option>)}
        </select>
      </RecordToolbar>
      {rows.length === 0 ? (
        <EmptyList Icon={Siren}>{range === 'out' && !query && !sector && !activity ? 'No team is out right now.' : 'No reports match.'}</EmptyList>
      ) : (
        <>
          <InterventionRows items={rows} selectedId={selected?.id} now={now} onSelect={select}
            label={RANGES.find((r) => r.id === range).label} />
          <p className="opsx-foot">{reportsSummary(rows)}</p>
        </>
      )}
    </RecordLayout>
  )
}
