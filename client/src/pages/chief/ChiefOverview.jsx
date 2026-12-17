import { useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import ScheduleTimeline from '../admin/components/ScheduleTimeline.jsx'
import AttentionTable from '../admin/components/AttentionTable.jsx'
import ApprovalsTable from '../../components/ApprovalsTable.jsx'
import { useAdminStore } from '../admin/store/useAdminStore.js'
import { needsAttention, onShiftAt } from '../admin/utils/attention.js'
import { useNow } from '../admin/utils/useNow.js'
import { dayKey } from '../admin/utils/attendance.js'
import { useOpsStore } from '../operations/store/useOpsStore.js'
import { isOngoing } from '../operations/utils/interventions.js'
import { fmtAgo } from '../../utils/date.js'
import { countByStatus, NOT_MARKED } from '../admin/utils/attendance.js'
import { departmentRows } from './utils/overview.js'
import { CHIEF_STOP, waitingFor } from '../../utils/routes.js'
import './Chief.css'

function greeting(now) {
  const h = now.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

// The Chief's home: the whole station on one page, read-only. Same calm layout as Admin's
// home, with a department-by-department table instead of the Log walk-in request button.
export default function ChiefOverview() {
  const navigate = useNavigate()
  const { shifts, personnel, requests, documents, departments, issues, docTypes } = useAdminStore()
  const { interventions } = useOpsStore()
  const now = useNow()
  const forMe = useMemo(() => waitingFor(documents, CHIEF_STOP), [documents])
  const typeMap = useMemo(() => new Map(docTypes.map((t) => [t.id, t.label])), [docTypes])
  const typeLabel = useCallback((id) => typeMap.get(id) ?? id, [typeMap])

  // Every status is counted, "not marked" included, so the summary adds up to the roster.
  const { total, onDuty, awol, notMarked } = useMemo(() => {
    const counts = countByStatus(personnel)
    return { total: personnel.length, onDuty: counts['on-duty'], awol: counts.awol, notMarked: counts[NOT_MARKED] }
  }, [personnel])
  const teamsOut = useMemo(() => interventions.filter(isOngoing).length, [interventions])
  const { rows, openRequests, overdue } = useMemo(() => {
    const list = needsAttention(requests, issues, now)
    const open = list.filter((r) => r.kind === 'request')
    return { rows: list, openRequests: open, overdue: open.filter((r) => r.rank === 0).length }
  }, [requests, issues, now])
  const deptSummary = useMemo(() => departmentRows(departments, requests, documents), [departments, requests, documents])
  const running = useMemo(() => onShiftAt(shifts, now.getHours() + now.getMinutes() / 60), [shifts, now])
  const nowLabel = now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
  const today = now.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })

  return (
    <>
      <section className="dash-band">
        <div className="dash-band__inner">
          <div>
            <p className="dash-band__date">{today} · Station overview</p>
            <h1>{greeting(now)}, Chief</h1>
          </div>
          <Link className="btn btn--gold" to="/chief/messages">Message a department</Link>
        </div>
      </section>

      <main className="dash">
        <section className="summary" aria-label="Station at a glance">
          <div className="summary__cell">
            <p className="summary__label">Marked on duty</p>
            <p className="summary__value">
              {onDuty} <span className="summary__of">of {total}</span>
            </p>
            <p className="summary__sub">Not marked: {notMarked}</p>
          </div>
          <div className={`summary__cell ${awol ? 'is-alert' : ''}`}>
            <p className="summary__label">AWOL</p>
            <p className="summary__value">{awol}</p>
          </div>
          <Link className="summary__cell summary__cell--link" to="/chief/operations">
            <p className="summary__label">Teams out now</p>
            <p className="summary__value">{teamsOut}</p>
          </Link>
          <div className={`summary__cell ${overdue ? 'is-alert' : ''}`}>
            <p className="summary__label">Open requests · station-wide</p>
            <p className="summary__value">
              {openRequests.length} {overdue > 0 && <span className="summary__note">{overdue} overdue</span>}
            </p>
          </div>
        </section>

        {forMe.length > 0 && (
          <section className="card attention">
            <header className="attention__head">
              <div className="attention__title">
                <h2 className="card__title">Waiting for your signature</h2>
                <span>Documents whose path ends with you</span>
              </div>
              <Link className="card__link" to="/chief/documents?view=approvals">
                Open <ArrowRight size={14} />
              </Link>
            </header>
            <ApprovalsTable
              documents={forMe}
              typeLabel={typeLabel}
              onSelect={(d) => navigate(`/chief/documents?view=approvals&id=${d.id}`)}
            />
          </section>
        )}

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
            <Link className="card__link" to="/chief/schedule">
              Full schedule <ArrowRight size={14} />
            </Link>
          </header>
          <ScheduleTimeline
            shifts={shifts}
            personnel={personnel}
            now={now}
            onSelect={(id) => navigate(`/chief/schedule?date=${dayKey()}&shift=${id}`)}
          />
        </section>

        <section className="card depts">
          <header className="attention__head">
            <h2 className="card__title">Departments</h2>
            <Link className="card__link" to="/chief/documents">
              All documents <ArrowRight size={14} />
            </Link>
          </header>
          <div className="depts__table" role="table" aria-label="Departments">
            <div className="depts__row depts__row--head" role="row">
              <span role="columnheader">Department</span>
              <span role="columnheader">Open requests</span>
              <span role="columnheader">Documents in review</span>
              <span role="columnheader">Latest upload</span>
            </div>
            {deptSummary.map((d) => (
              <div key={d.dept} className="depts__row" role="row">
                <strong role="cell">{d.dept}</strong>
                <span role="cell">
                  {d.openRequests || '—'}
                  {d.overdue > 0 && <span className="tag tag--danger">{d.overdue} overdue</span>}
                </span>
                <span role="cell">{d.inReview || '—'}</span>
                <span role="cell" className="depts__muted">
                  {d.lastUpload ? `${d.lastUpload.title} · ${fmtAgo(d.lastUpload.createdAt)}` : 'Nothing yet'}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="card attention">
          <header className="attention__head">
            <div className="attention__title">
              <h2 className="card__title">Needs attention</h2>
              <span>Handled by Admin · shown here so you can follow up</span>
            </div>
          </header>
          <AttentionTable
            rows={rows.slice(0, 6)}
            now={now}
            onOpenRequest={(r) => navigate(`/chief/requests?id=${r.id}`)}
          />
        </section>
      </main>
    </>
  )
}
