import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, FileUp, Maximize2, Minimize2, Plus, ShieldAlert, UserMinus, Users } from 'lucide-react'
import DocList from './components/DocList.jsx'
import ScheduleTimeline from './components/ScheduleTimeline.jsx'
import ShiftModal from './components/ShiftModal.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import WorkspacePage from '../../components/WorkspacePage.jsx'
import WorkspaceOverview from './components/WorkspaceOverview.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { fmtAgo, fmtDue, isOverdue } from '../../utils/date.js'
import { DOC_STATUS } from '../../utils/documents.js'
import { workspaceDestination, usesWorkspace } from '../../utils/workspaceNavigation.js'

const ISSUE_TONE = { AWOL: 'danger', Leave: 'info', Incident: 'warn', Admin: 'neutral' }

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const { shifts, personnel, requests, documents, issues, saveShift: storeShift } = useAdminStore()
  const [expanded, setExpanded] = useState(false)
  const [openShiftId, setOpenShiftId] = useState(null)
  const [shiftFeedback, setShiftFeedback] = useState('')

  const total = personnel.length
  const count = (status) => personnel.filter((p) => p.status === status).length
  const share = (n) => `${Math.round((n / Math.max(total, 1)) * 100)}% of roster`
  const stats = [
    { label: 'Active personnel', value: total, note: `${shifts.length} batches`, tone: 'blue', Icon: Users },
    { label: 'On duty', value: count('on-duty'), note: share(count('on-duty')), tone: 'ok', Icon: CheckCircle2 },
    { label: 'Absent', value: count('absent'), note: share(count('absent')), tone: 'info', Icon: UserMinus },
    { label: 'AWOL', value: count('awol'), note: count('awol') ? 'Needs follow-up' : 'None today', tone: 'danger', Icon: ShieldAlert },
  ]

  const openShift = shifts.find((s) => s.id === openShiftId)

  // Open requests, soonest due first; urgent wins a tie.
  const upcoming = requests
    .filter((r) => r.status === 'pending' || r.status === 'in_progress')
    .sort((a, b) => new Date(a.due) - new Date(b.due) || b.urgent - a.urgent)
  const recentUploads = [...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const today = new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  function saveShift(change) {
    storeShift(change)
    if (workspace) setShiftFeedback('Demo schedule saved.')
    setOpenShiftId(null)
  }

  // Requests are a tab of Documents in the original view; the workspace view keeps its own page.
  const requestsRoute = (query) => workspace
    ? workspaceDestination('/admin/requests', true, query)
    : workspaceDestination('/admin/documents', false, { view: 'requests', ...query })
  const documentsRoute = (query) => workspaceDestination('/admin/documents', workspace, query)
  const newRequest = (
    <button className={`btn btn--primary${workspace ? ' workspace-toolbar-action' : ''}`} title={workspace ? 'New request' : undefined} onClick={() => navigate(requestsRoute({ new: '1' }))}>
      <Plus size={16} aria-hidden="true" /> {workspace ? <span>New request</span> : 'Log request'}
    </button>
  )
  const dashboard = workspace ? (
    <WorkspacePage title="Overview" actions={newRequest} feedback={shiftFeedback} scroll>
      <WorkspaceOverview
        greeting={greeting()}
        date={today}
        stats={stats}
        requests={upcoming}
        issues={issues}
        documents={recentUploads}
        requestsRoute={requestsRoute}
        documentsRoute={documentsRoute}
        shifts={shifts}
        personnel={personnel}
        scheduleExpanded={expanded}
        onToggleSchedule={() => setExpanded((value) => !value)}
        onSelectShift={(id) => {
          setShiftFeedback('')
          setOpenShiftId(id)
        }}
      />
    </WorkspacePage>
  ) : (
    <main className={`dash ${expanded ? 'is-expanded' : ''}`}>
      <header className="page-head area-head">
        <div>
          <p className="page-head__eyebrow">{today}</p>
          <h1>{greeting()}, Admin</h1>
        </div>
        <div className="page-head__actions"><WorkspaceViewLink toWorkspace />{newRequest}</div>
      </header>

      <section className="stats area-stats" aria-label="Daily admin monitoring">
        {stats.map(({ label, value, note, tone, Icon }) => (
          <div key={label} className={`stat stat--${tone}`}>
            <span className="stat__icon">
              <Icon size={18} />
            </span>
            <div>
              <p className="stat__label">{label}</p>
              <p className="stat__value">{value}</p>
              <p className="stat__note">{note}</p>
            </div>
          </div>
        ))}
      </section>

      <DocList
        className="area-requests"
        title="Upcoming requests"
        items={upcoming}
        limit={expanded ? 10 : 7}
        moreTo={requestsRoute()}
        empty="No open requests. You're all caught up."
        onSelect={(r) => navigate(requestsRoute({ id: r.id }))}
        renderMeta={(r) => `${r.department} · ${fmtDue(r.due)}`}
        renderTag={(r) =>
          isOverdue(r) ? (
            <span className="tag tag--danger">Overdue</span>
          ) : (
            r.urgent && <span className="tag tag--warn">Urgent</span>
          )
        }
      />

      <section className="card area-schedule">
        <header className="card__head">
          <div>
            <h2 className="card__title">Personnel schedule</h2>
            <p className="card__sub">Today's batches. Click a batch to see or edit who's assigned.</p>
          </div>
          <button className="btn btn--ghost btn--sm" onClick={() => setExpanded((v) => !v)}>
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {expanded ? 'Collapse' : 'Expand'}
          </button>
        </header>
        <ScheduleTimeline shifts={shifts} personnel={personnel} expanded={expanded} onSelect={setOpenShiftId} />
      </section>

      {!expanded && (
        <>
          <DocList
            className="area-issues"
            title="Personnel issues"
            icon={AlertTriangle}
            items={issues}
            limit={4}
            renderMeta={(i) => `Filed ${i.filed}`}
            renderTag={(i) => <span className={`tag tag--${ISSUE_TONE[i.type] ?? 'neutral'}`}>{i.type}</span>}
          />
          <DocList
            className="area-uploads"
            title="Recent uploads"
            icon={FileUp}
            items={recentUploads}
            limit={4}
            moreTo={documentsRoute()}
            onSelect={(d) => navigate(documentsRoute({ id: d.id }))}
            renderMeta={(d) => `${d.department} · ${fmtAgo(d.createdAt)}`}
            renderTag={(d) => <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>}
          />
        </>
      )}
    </main>
  )

  return (
    <>
      {dashboard}
      {openShift && (
        <ShiftModal
          key={openShift.id}
          workspace={workspace}
          shift={openShift}
          shifts={shifts}
          personnel={personnel}
          onSave={saveShift}
          onClose={() => setOpenShiftId(null)}
        />
      )}
    </>
  )
}
