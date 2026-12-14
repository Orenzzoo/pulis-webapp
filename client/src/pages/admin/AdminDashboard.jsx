import { useSearchParams } from 'react-router-dom'
import WorkspaceViewLink from '../../components/WorkspaceViewLink.jsx'
import WorkspaceDashboard from './WorkspaceDashboard.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import ScheduleTimeline from './components/ScheduleTimeline.jsx'
import AttentionTable from './components/AttentionTable.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { needsAttention, onShiftAt } from './utils/attention.js'
import { askedOf } from '../../utils/requests.js'
import { useNow } from './utils/useNow.js'
import { dayKey, NOT_MARKED } from './utils/attendance.js'

function greeting(now) {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// Admin home: a navy header band, one summary strip, today's shifts across the full width,
// and one "Needs attention" list that merges open requests and personnel issues.
export default function AdminDashboard() {
  const [params] = useSearchParams()
  return usesWorkspace(params) ? <WorkspaceDashboard /> : <ClassicDashboard />
}

function ClassicDashboard() {
  const navigate = useNavigate()
  const { shifts, personnel, requests, issues } = useAdminStore()

  const { total, onDuty, absent, awol, notMarked } = useMemo(() => {
    const counts = { total: personnel.length, onDuty: 0, absent: 0, awol: 0, notMarked: 0 }
    for (const p of personnel) {
      if (p.status === 'on-duty') counts.onDuty += 1
      else if (p.status === 'absent') counts.absent += 1
      else if (p.status === 'awol') counts.awol += 1
      else if (p.status === NOT_MARKED) counts.notMarked += 1
    }
    return counts
  }, [personnel])

  const now = useNow()
  const nowLabel = now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  const running = useMemo(() => onShiftAt(shifts, now.getHours() + now.getMinutes() / 60), [shifts, now])
  const today = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  // Only what departments asked of Admin; what Admin asked others is theirs to prepare.
  const { rows, openRequests } = useMemo(() => {
    const list = needsAttention(askedOf(requests, 'Admin Dept'), issues, now)
    return { rows: list, openRequests: list.filter((r) => r.kind === 'request').length }
  }, [requests, issues, now])
  // Operations owns the schedule; a batch opens its crew on the read-only schedule page.
  const openShift = (id) => navigate(`/admin/schedule?date=${dayKey()}&shift=${id}`)

  return (
    <>
      <section className="dash-band">
        <div className="dash-band__inner">
          <div>
            <p className="dash-band__date">{today}</p>
            <h1>{greeting(now)}, Admin</h1>
          </div>
          <WorkspaceViewLink toWorkspace />
          <button className="btn btn--gold" onClick={() => navigate('/admin/documents?view=requests&new=1')}>
            <Plus size={16} strokeWidth={2.4} /> Log walk-in request
          </button>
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
            <Link className="summary__link" to="/admin/attendance">
              {notMarked > 0 ? `${notMarked} not marked yet` : 'Attendance'} <ArrowRight size={13} />
            </Link>
          </div>
          <div className="summary__cell">
            <p className="summary__label">Absent</p>
            <p className="summary__value">{absent}</p>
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
            <Link className="card__link" to="/admin/schedule">
              Full schedule <ArrowRight size={14} />
            </Link>
          </header>
          <ScheduleTimeline shifts={shifts} personnel={personnel} now={now} onSelect={openShift} />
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

    </>
  )
}
