import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import ScheduleTimeline from './components/ScheduleTimeline.jsx'
import ShiftModal from './components/ShiftModal.jsx'
import AttentionTable from './components/AttentionTable.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { needsAttention, onShiftAt } from './utils/attention.js'
import { askedOf } from '../../utils/requests.js'
import { useNow } from './utils/useNow.js'
import { NOT_MARKED } from './utils/attendance.js'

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
  const { shifts, personnel, requests, issues, saveShift: storeShift } = useAdminStore()
  const [openShiftId, setOpenShiftId] = useState(null)

  const total = personnel.length
  const count = (status) => personnel.filter((p) => p.status === status).length
  const onDuty = count('on-duty')
  const awol = count('awol')
  const notMarked = count(NOT_MARKED)

  const now = useNow()
  const nowLabel = now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  const running = onShiftAt(shifts, now.getHours() + now.getMinutes() / 60)
  const today = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  // Only what departments asked of Admin; what Admin asked others is theirs to prepare.
  const rows = needsAttention(askedOf(requests, 'Admin Dept'), issues, now)
  const openRequests = rows.filter((r) => r.kind === 'request').length
  const openShift = shifts.find((s) => s.id === openShiftId)

  function saveShift(change) {
    storeShift(change)
    setOpenShiftId(null)
  }

  return (
    <>
      <section className="dash-band">
        <div className="dash-band__inner">
          <div>
            <p className="dash-band__date">{today}</p>
            <h1>{greeting()}, Admin</h1>
          </div>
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
