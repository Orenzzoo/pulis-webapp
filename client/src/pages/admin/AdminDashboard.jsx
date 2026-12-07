import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Plus, ShieldAlert, UserMinus, Users } from 'lucide-react'
import ScheduleTimeline from './components/ScheduleTimeline.jsx'
import ShiftModal from './components/ShiftModal.jsx'
import AttentionTable from './components/AttentionTable.jsx'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import WorkspacePage from '../../components/WorkspacePage.jsx'
import WorkspaceOverview from './components/WorkspaceOverview.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { needsAttention, onShiftAt } from './utils/attention.js'
import { useNow } from './utils/useNow.js'
import { workspaceDestination, usesWorkspace } from '../../utils/workspaceNavigation.js'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// Admin home: a navy header band, one summary strip, today's shifts across the full width,
// and one "Needs attention" list that merges open requests and personnel issues.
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
  const onDuty = count('on-duty')
  const awol = count('awol')

  const now = useNow()
  const nowLabel = now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  const running = onShiftAt(shifts, now.getHours() + now.getMinutes() / 60)
  const today = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  const rows = needsAttention(requests, issues, now)
  const openRequests = rows.filter((r) => r.kind === 'request').length
  const openShift = shifts.find((s) => s.id === openShiftId)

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

  if (workspace) {
    // The workspace overview keeps its own summary: roster stats, open requests, recent uploads.
    const share = (n) => `${Math.round((n / Math.max(total, 1)) * 100)}% of roster`
    const stats = [
      { label: 'Active personnel', value: total, note: `${shifts.length} batches`, tone: 'blue', Icon: Users },
      { label: 'On duty', value: onDuty, note: share(onDuty), tone: 'ok', Icon: CheckCircle2 },
      { label: 'Absent', value: count('absent'), note: share(count('absent')), tone: 'info', Icon: UserMinus },
      { label: 'AWOL', value: awol, note: awol ? 'Needs follow-up' : 'None today', tone: 'danger', Icon: ShieldAlert },
    ]
    // Open requests, soonest due first; urgent wins a tie.
    const upcoming = requests
      .filter((r) => r.status === 'pending' || r.status === 'in_progress')
      .sort((a, b) => new Date(a.due) - new Date(b.due) || b.urgent - a.urgent)
    const recentUploads = [...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const newRequest = (
      <button className="btn btn--primary workspace-toolbar-action" title="New request" onClick={() => navigate(requestsRoute({ new: '1' }))}>
        <Plus size={16} aria-hidden="true" /> <span>New request</span>
      </button>
    )
    return (
      <>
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
        {openShift && (
          <ShiftModal workspace shift={openShift} shifts={shifts} personnel={personnel} onSave={saveShift} onClose={() => setOpenShiftId(null)} />
        )}
      </>
    )
  }

  return (
    <>
      <section className="dash-band">
        <div className="dash-band__inner">
          <div>
            <p className="dash-band__date">{today}</p>
            <h1>{greeting()}, Admin</h1>
          </div>
          <div className="page-head__actions">
            <WorkspaceViewLink toWorkspace />
            <button className="btn btn--gold" onClick={() => navigate('/admin/documents?view=requests&new=1')}>
              <Plus size={16} strokeWidth={2.4} /> Log request
            </button>
          </div>
        </div>
      </section>

      <main className="dash">
        <section className="summary" aria-label="Today at a glance">
          <div className="summary__cell">
            <p className="summary__label">Active personnel</p>
            <p className="summary__value">{total}</p>
          </div>
          <div className="summary__cell">
            <p className="summary__label">On duty now</p>
            <p className="summary__value">
              {onDuty} <span className="summary__pct">{Math.round((onDuty / Math.max(total, 1)) * 100)}%</span>
            </p>
          </div>
          <div className="summary__cell">
            <p className="summary__label">Absent</p>
            <p className="summary__value">{count('absent')}</p>
          </div>
          <div className={`summary__cell ${awol ? 'is-alert' : ''}`}>
            <p className="summary__label">AWOL</p>
            <p className="summary__value">
              {awol} {awol > 0 && <span className="summary__note">Needs follow-up</span>}
            </p>
          </div>
        </section>

        <section className="card schedule">
          <header className="schedule__head">
            <div className="schedule__title">
              <h2 className="card__title">Today's shifts</h2>
              <span className="schedule__now">
                <i aria-hidden="true" />
                Now {nowLabel}
                {running.length > 0 && ` · ${running.map((s) => s.name).join(' and ')} on shift`}
              </span>
            </div>
            <span className="schedule__hint">Click a batch to see or edit who's assigned</span>
          </header>
          <ScheduleTimeline shifts={shifts} personnel={personnel} now={now} expanded={false} onSelect={setOpenShiftId} />
        </section>

        <section className="card attention">
          <header className="attention__head">
            <div className="attention__title">
              <h2 className="card__title">Needs attention</h2>
              <span>
                {openRequests} request{openRequests === 1 ? '' : 's'} · {issues.length} personnel issue{issues.length === 1 ? '' : 's'}
              </span>
            </div>
            <Link className="card__link" to="/admin/documents?view=requests">
              All requests <ArrowRight size={14} />
            </Link>
          </header>
          <AttentionTable
            rows={rows.slice(0, 6)}
            onOpenRequest={(r) => navigate(`/admin/documents?view=requests&id=${r.id}`)}
          />
        </section>
      </main>
      {openShift && (
        <ShiftModal
          key={openShift.id}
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
