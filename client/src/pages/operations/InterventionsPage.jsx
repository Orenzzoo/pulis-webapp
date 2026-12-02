import { useId, useRef, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, ChevronRight, ClipboardList, FileText, Mail, PanelRight, Siren, Users, X } from 'lucide-react'
import TopBar from '../../components/TopBar.jsx'
import WorkspaceDialog from '../../components/WorkspaceDialog.jsx'
import WorkspacePage from '../../components/WorkspacePage.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import InterventionDetail from './components/InterventionDetail.jsx'
import InterventionForm from './components/InterventionForm.jsx'
import MessageBox from './components/MessageBox.jsx'
import { useOpsStore } from './store/useOpsStore.js'
import { blankForm, fmtDuration, formToReport, isOngoing, loginMessage, sectorLabel } from './utils/interventions.js'
import './Interventions.css'
import './WorkspaceOperations.css'

const NAV = [
  { label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { label: 'Documents', Icon: FileText },
  { label: 'Messages', Icon: Mail },
]
const WORKSPACE_NAV = [{ title: 'Intervention reports', Icon: ClipboardList, to: '/operations' }]
const activityFirstQuery = '(56rem < width <= 72rem), (72rem < width <= 90rem) and (height <= 50rem)'

const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString()
const clock = (iso) => new Date(iso).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })

function subscribeToReportingLayout(onChange) {
  const media = window.matchMedia(activityFirstQuery)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function prefersActivityFirst() {
  return window.matchMedia(activityFirstQuery).matches
}

function jumpTo(heading, section) {
  heading?.focus({ preventScroll: true })
  heading?.closest(section)?.scrollIntoView({ block: 'start', inline: 'nearest' })
}

function TeamList({ title, items, empty, onOpen, workspace }) {
  const Heading = workspace ? 'h3' : 'h2'
  return (
    <section className="card teamlist">
      <Heading className="card__title">
        {title}
        <span className="card__count">{items.length}</span>
      </Heading>
      {items.length === 0 ? (
        <p className="teamlist__empty">{empty}</p>
      ) : (
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <button id={`ops-team-${i.id}`} type="button" onClick={() => onOpen(i.id)}>
                <span className={`teamlist__dot ${isOngoing(i) ? 'is-out' : ''}`} aria-hidden="true" />
                <span className="teamlist__main">
                  <strong>{sectorLabel(i)} · {i.activity}</strong>
                  <small>{i.location}</small>
                  <small>
                    {isOngoing(i)
                      ? `Out since ${clock(i.startAt)} · ${fmtDuration(i.startAt)}`
                      : `${clock(i.startAt)}–${clock(i.endAt)} · ${i.teamLeader}`}
                  </small>
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function InterventionsPage() {
  const store = useOpsStore()
  const { interventions, sectors, activities, roster, station } = store
  const [params, setParams] = useSearchParams()
  const [form, setForm] = useState(() => blankForm(interventions[0]?.commander ?? ''))
  const [logged, setLogged] = useState(null) // the report just saved, for the success banner
  const activityHeading = useRef(null)
  const previewHeading = useRef(null)
  const confirmation = useRef(null)
  const detailTitle = useId()
  const workspace = usesWorkspace(params)
  const activityFirst = useSyncExternalStore(subscribeToReportingLayout, prefersActivityFirst)

  const selected = interventions.find((i) => i.id === params.get('id'))
  const out = interventions.filter(isOngoing).sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
  const backToday = interventions.filter((i) => !isOngoing(i) && isToday(i.endAt))

  function select(id) {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id)
    else next.delete('id')
    setParams(next)
  }

  function closeDetails() {
    select(null)
    if (workspace && selected) {
      requestAnimationFrame(() => {
        const target = document.getElementById(`ops-team-${selected.id}`) ?? activityHeading.current
        target?.focus()
      })
    }
  }

  function save(report) {
    const item = store.logIntervention(report)
    setLogged(item)
    setForm(blankForm(report.commander))
    if (workspace) requestAnimationFrame(() => confirmation.current?.focus())
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const sectionActions = workspace && (
    <>
      <button type="button" className="btn btn--ghost" onClick={() => jumpTo(previewHeading.current, '.msgbox--draft')}>
        <PanelRight size={16} aria-hidden="true" /> Draft preview
      </button>
      <button type="button" className="btn btn--ghost" onClick={() => jumpTo(activityHeading.current, '.ops-activity')}>
        <Users size={16} aria-hidden="true" /> Team activity
      </button>
    </>
  )

  const preview = (
    <MessageBox key="preview" title={workspace ? 'Draft report preview' : 'Group-chat preview'}
      text={loginMessage(formToReport(form), station)} workspace={workspace} headingRef={previewHeading} draft={workspace} />
  )
  const activity = (
    <div key="activity" className={workspace ? 'ops-activity' : 'ops-legacy-activity'}>
      {workspace && <h2 ref={activityHeading} tabIndex={-1}>Team activity</h2>}
      <TeamList title="Out now" items={out} empty="No team is out right now." onOpen={select} workspace={workspace} />
      <TeamList title="Back today" items={backToday} empty="No team has logged out yet today." onOpen={select} workspace={workspace} />
    </div>
  )

  const content = (
    <>
      <div className="ops__grid">
        <div className="ops__main">
          {workspace && <nav className="ops-section-nav" aria-label="Report sections">{sectionActions}</nav>}
          {logged && (
            <section className="card ops__done" role={workspace ? undefined : 'status'}>
              <header>
                <CheckCircle2 size={20} aria-hidden="true" />
                <div role={workspace ? 'status' : undefined}>
                  <strong ref={confirmation} tabIndex={workspace ? -1 : undefined}>
                    {workspace ? 'Departure logged' : `${logged.id} logged: ${sectorLabel(logged)}, ${logged.activity}`}
                  </strong>
                  {workspace
                    ? <small>{logged.id} · {sectorLabel(logged)} · {logged.activity}. Open the team under Out now to record its return.</small>
                    : <small>Copy the report below into the group chat. Log the team out from "Out now" when they're back.</small>}
                </div>
                <button className="modal__close" onClick={() => setLogged(null)} aria-label="Dismiss">
                  <X size={18} />
                </button>
              </header>
              <MessageBox title="Log-in report" text={loginMessage(logged, station)} workspace={workspace} />
            </section>
          )}

          <InterventionForm
            value={form}
            onChange={setForm}
            sectors={sectors}
            activities={activities}
            roster={roster}
            onAddSector={store.addSector}
            onSave={save}
            workspace={workspace}
          />
        </div>

        <aside className="ops__side">
          {workspace && activityFirst ? [activity, preview] : [preview, activity]}
        </aside>
      </div>

      {selected && <InterventionDetails id={detailTitle} item={selected} station={station} onReturn={store.logOutIntervention}
        onClose={closeDetails} workspace={workspace} />}
    </>
  )

  return workspace ? (
    <WorkspaceShell title="Operations" label="Operations workspace" homeLabel="PULIS operations" destinations={WORKSPACE_NAV}>
      <WorkspacePage title="Intervention reports" className="ops-page" scroll actions={
        <div className="ops-toolbar-shortcuts">{sectionActions}</div>
      }>
        <div className="ops-workspace">{content}</div>
      </WorkspacePage>
    </WorkspaceShell>
  ) : (
    <div className="admin">
      <TopBar nav={NAV} />
      <main className="ops">
        <header className="page-head">
          <div>
            <h1>Police intervention report</h1>
            <p>Fill this in when a team heads out. PULIS writes the group-chat report; copy it into Viber.</p>
          </div>
          <div className="page-head__actions"><WorkspaceViewLink toWorkspace /></div>
        </header>
        {content}
      </main>
    </div>
  )
}

function InterventionDetails({ id, item, station, onReturn, onClose, workspace }) {
  const detail = (
    <div className="modal__card ops__detail" onMouseDown={(e) => e.stopPropagation()}
      role={workspace ? undefined : 'dialog'} aria-modal={workspace ? undefined : 'true'} aria-labelledby={workspace ? undefined : id}>
      <InterventionDetail key={item.id} item={item} station={station} titleId={id} workspace={workspace}
        onLogOut={(endAt, remarks) => onReturn(item.id, endAt, remarks)} onClose={onClose} />
    </div>
  )

  return workspace ? (
    <WorkspaceDialog key={item.id} labelledBy={id} onClose={onClose}>{detail}</WorkspaceDialog>
  ) : (
    <div className="modal" onMouseDown={onClose}>{detail}</div>
  )
}
