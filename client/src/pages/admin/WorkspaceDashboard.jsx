import { countByStatus, dayKey, NOT_MARKED } from './utils/attendance.js'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Plus, ShieldAlert, UserMinus, Users } from 'lucide-react'
import WorkspacePage from '../../components/WorkspacePage.jsx'
import WorkspaceOverview from './components/WorkspaceOverview.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { useNow } from './utils/useNow.js'
import { classicDestination, workspaceDestination, usesWorkspace } from '../../utils/workspaceNavigation.js'

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// Admin home: a navy header band, one summary strip, today's shifts across the full width,
// and one "Needs attention" list that merges open requests and personnel issues.
export default function WorkspaceDashboard() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const { shifts, personnel, requests, documents, issues } = useAdminStore()
  const [expanded, setExpanded] = useState(false)

  const total = personnel.length
  // Every status is counted, "not marked" included, so the summary adds up to the roster.
  const counts = countByStatus(personnel)
  const count = (status) => counts[status]
  const onDuty = count('on-duty')
  const awol = count('awol')
  const notMarked = count(NOT_MARKED)

  const now = useNow()
  const today = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })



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
      { label: 'Not marked', value: notMarked, note: notMarked ? 'Roll call open' : 'All marked', tone: 'warn' },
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
        <WorkspacePage title="Overview" actions={newRequest} scroll>
          <WorkspaceOverview
            greeting={greeting()}
            date={today}
            stats={stats}
            requests={upcoming}
            issues={issues}
            documents={recentUploads}
            requestsRoute={requestsRoute}
            documentsRoute={documentsRoute}
            attendanceTo={classicDestination('/admin/attendance')}
            shifts={shifts}
            personnel={personnel}
            scheduleExpanded={expanded}
            onToggleSchedule={() => setExpanded((value) => !value)}
            onSelectShift={(id) => navigate(workspaceDestination('/admin/schedule', false, { date: dayKey(), shift: id, from: 'workspace' }))}
          />
        </WorkspacePage>
      </>
    )
  }

  return null
}
