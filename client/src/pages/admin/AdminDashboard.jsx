import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, ClipboardCheck, Plus } from 'lucide-react'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import { DOC_STATUS } from '../../utils/documents.js'
import { askedOf } from '../../utils/requests.js'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import { shiftsOn } from '../../utils/schedule.js'
import HomeDutySchedule from './components/HomeDutySchedule.jsx'
import HomeSummary from './components/HomeSummary.jsx'
import AdminHomeRequests from './components/AdminHomeRequests.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { needsAttention } from './utils/attention.js'
import { countStatuses, dayKey } from './utils/attendance.js'
import { fmtAgoAt, fmtStationDate, greeting, onDutyNow } from './utils/stationTime.js'
import { useNow } from './utils/useNow.js'
import WorkspaceDashboard from './WorkspaceDashboard.jsx'
import './AdminHome.css'

const attendancePath = '/admin/attendance'
const documentsPath = '/admin/documents'
const requestsPath = '/admin/documents?view=requests'

const issueTone = { AWOL: 'danger', Incident: 'info', Leave: 'warn', Admin: 'neutral' }
// Home borrows the shared .tag pills: the .status--* pills live in Documents.css, which only
// loads with the Documents page, so they would look different before and after a visit there.
const docTone = { released: 'ok', approved: 'ok', ready: 'ok', in_review: 'warn', validating: 'info', on_route: 'info', returned: 'danger' }

function HomeSidePanels({ issues, documents, now }) {
  return (
    <div className="home-side">
      <section className="card home-panel" aria-labelledby="personnel-issues">
        <header className="home-panel__head"><h2 id="personnel-issues" tabIndex={-1}>Personnel issues</h2><span className="home-note">{issues.length} open</span></header>
        {issues.length ? <ul className="home-list">
          {needsAttention([], issues).map(({ item }) => (
            <li key={item.id}>
              <span><strong>{item.title}</strong><small>Filed {item.filed}</small></span>
              <span className={'tag tag--' + (issueTone[item.type] ?? 'neutral')}>{item.type}</span>
            </li>
          ))}
        </ul> : <p className="home-empty">No personnel issues to display.</p>}
      </section>
      <section className="card home-panel" aria-labelledby="recent-uploads">
        <header className="home-panel__head"><h2 id="recent-uploads">Recent uploads</h2><Link className="home-link" to={documentsPath}>All documents <ArrowRight size={14} aria-hidden="true" /></Link></header>
        {documents.length ? <ul className="home-list">
          {[...documents].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4).map((doc) => (
            <li key={doc.id}><Link to={documentsPath + '?id=' + encodeURIComponent(doc.id)}>
              <span><strong>{doc.title}</strong><small>{doc.department} · {fmtAgoAt(doc.createdAt, now)}</small></span>
              <span className={'tag tag--' + (docTone[doc.status] ?? 'neutral')}>{DOC_STATUS[doc.status] ?? doc.status}</span>
            </Link></li>
          ))}
        </ul> : <p className="home-empty">No recent uploads.</p>}
      </section>
    </div>
  )
}

function UnifiedAdminHome() {
  const { schedules, attendance, attendanceError, personnel, requests, issues, documents, department } = useAdminStore()
  const now = useNow()
  // Read from the clock, not the store's load-time date, so the page rolls over at Manila midnight.
  const today = dayKey(now)
  const shifts = shiftsOn(schedules, today)
  const rollCall = countStatuses(attendance, today, personnel)
  return (
    <main className="admin-home">
      <header className="home-intro">
        <div>
          <p>{fmtStationDate(now)}</p>
          <h1>{greeting(now)}, Admin</h1>
        </div>
        <div className="home-actions">
          <WorkspaceViewLink toWorkspace className="home-workspace-link" />
          <Link className="btn btn--ghost" to={attendancePath}><ClipboardCheck size={16} aria-hidden="true" /> Take attendance</Link>
          <Link className="btn btn--primary" to={requestsPath + '&new=1'}><Plus size={16} aria-hidden="true" /> Log walk-in request</Link>
        </div>
      </header>
      {/* Live mode only: without today's roll call the counts below would read as zeros. */}
      {attendanceError && <p className="form__error" role="alert">Attendance couldn't be loaded, so the counts below may be out of date. {attendanceError}</p>}
      <HomeSummary rosterSize={personnel.length} shiftCount={shifts.length} onDutyNow={onDutyNow(schedules, attendance, now)} rollCall={rollCall} />
      <div className="home-grid">
        <div className="home-primary">
          <HomeDutySchedule schedules={schedules} attendance={attendance} now={now} />
          <AdminHomeRequests requests={askedOf(requests, department)} now={now} requestsPath={requestsPath} />
        </div>
        <HomeSidePanels issues={issues} documents={documents} now={now} />
      </div>
    </main>
  )
}

export default function AdminDashboard() {
  const [params] = useSearchParams()
  return usesWorkspace(params) ? <WorkspaceDashboard /> : <UnifiedAdminHome />
}
