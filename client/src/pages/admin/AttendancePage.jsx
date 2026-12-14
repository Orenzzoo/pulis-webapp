import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCheck, ChevronLeft, ChevronRight, Users, X } from 'lucide-react'
import AttendanceRow from './components/AttendanceRow.jsx'
import { useAdminStore } from './store/useAdminStore.js'
import { assignmentsOn, shiftsOn } from '../../utils/schedule.js'
import {
  addDays,
  ATTENDANCE_STATUSES,
  countStatuses,
  fmtDayKey,
  isValidKey,
  NOT_MARKED,
  STATUS_LABEL,
  statusOn,
} from './utils/attendance.js'
import { cameFromWorkspace } from '../../utils/workspaceNavigation.js'
import './Requests.css' // .toolbar
import './Documents.css' // .viewtabs
import './Attendance.css'

const STATUS_IDS = [...ATTENDANCE_STATUSES.map((s) => s.id), NOT_MARKED]

// Roll call: pick a date and a batch, then set each person's status for that day. Who is on
// each batch that day comes from Operations' duty schedule.
export default function AttendancePage() {
  const { schedules, personnel, attendance, today, markAttendance, markAllOnDuty } = useAdminStore()
  const [params, setParams] = useSearchParams()

  // A typed-in or stale URL falls back to today and the first batch.
  const date = isValidKey(params.get('date')) ? params.get('date') : today
  const shifts = useMemo(() => shiftsOn(schedules, date), [schedules, date])
  const onDay = useMemo(() => assignmentsOn(schedules, date), [schedules, date])
  const shift = shifts.find((s) => s.id === params.get('batch')) ?? shifts[0] ?? { id: '', name: 'No schedule' }
  const shiftId = shift.id
  const readOnly = date > today // 'YYYY-MM-DD' strings sort like dates

  // Clicking a count shows only that status. Changing date or batch clears it.
  const filter = STATUS_IDS.includes(params.get('status')) ? params.get('status') : null
  const select = (change) => {
    const next = { date, batch: shiftId, ...change }
    if ('date' in change || 'batch' in change) delete next.status
    else if (!('status' in change) && filter) next.status = filter
    if (!next.status) delete next.status
    // Opened from the workspace menu: keep the way back through date, batch and filter changes.
    if (cameFromWorkspace(params)) next.from = 'workspace'
    setParams(next, { replace: true })
  }

  const crew = useMemo(() => personnel.filter((p) => onDay[p.id] === shiftId), [personnel, onDay, shiftId])
  const day = attendance[date] ?? {}
  const counts = useMemo(() => countStatuses(attendance, date, crew), [attendance, date, crew])
  const unmarked = useMemo(() => crew.filter((p) => statusOn(attendance, date, p.id) === NOT_MARKED), [attendance, date, crew])
  // The filtered rows are picked when the filter is chosen, so someone changed to another status
  // stays in view until the next click instead of vanishing mid roll call.
  const filterKey = filter ? `${date}|${shift.id}|${filter}` : null
  const [picked, setPicked] = useState({ key: null, ids: [] })
  if (filterKey && picked.key !== filterKey) {
    setPicked({ key: filterKey, ids: crew.filter((p) => statusOn(attendance, date, p.id) === filter).map((p) => p.id) })
  }
  const shown = filter ? crew.filter((p) => picked.ids.includes(p.id)) : crew

  return (
    <main className="attendance">
      <header className="page-head">
        <div>
          <h1>Attendance</h1>
          <p>Take the roll call for each batch. Most people are present: mark everyone, then change the exceptions.</p>
        </div>
        <div className="page-head__actions attendance__date">
          <button className="btn btn--ghost btn--icon" onClick={() => select({ date: addDays(date, -1) })} aria-label="Previous day">
            <ChevronLeft size={18} />
          </button>
          <input
            type="date"
            value={date}
            max={today}
            aria-label="Date"
            onChange={(e) => isValidKey(e.target.value) && select({ date: e.target.value })}
          />
          <button
            className="btn btn--ghost btn--icon"
            onClick={() => select({ date: addDays(date, 1) })}
            disabled={date >= today}
            aria-label="Next day"
          >
            <ChevronRight size={18} />
          </button>
          {date !== today && (
            <button className="btn btn--ghost" onClick={() => select({ date: today })}>
              Today
            </button>
          )}
        </div>
      </header>

      <nav className="viewtabs" aria-label="Batches">
        {shifts.map((s) => {
          const left = personnel.filter((p) => onDay[p.id] === s.id && statusOn(attendance, date, p.id) === NOT_MARKED).length
          return (
            <button key={s.id} className={s.id === shift.id ? 'is-active' : ''} onClick={() => select({ batch: s.id })}>
              {s.name}
              {left > 0 && !readOnly && <span className="is-alert" title={`${left} not marked`}>{left}</span>}
            </button>
          )
        })}
      </nav>

      <section className="card attendance__main">
        <div className="toolbar attendance__toolbar">
          <div>
            <h2 className="card__title">
              <Users size={18} /> {shift.name} · {fmtDayKey(date)}
            </h2>
            <div className="attendance__counts" role="group" aria-label="Show only one status">
              {STATUS_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`badge badge--${id} ${filter === id ? 'is-on' : ''}`}
                  aria-pressed={filter === id}
                  onClick={() => select({ status: filter === id ? undefined : id })}
                >
                  {STATUS_LABEL[id]} {counts[id]}
                </button>
              ))}
              {filter && (
                <button type="button" className="attendance__clear" onClick={() => select({ status: undefined })}>
                  <X size={14} /> Show everyone
                </button>
              )}
            </div>
          </div>
          {!readOnly && (
            <button
              className="btn btn--primary"
              disabled={unmarked.length === 0}
              onClick={() => markAllOnDuty({ date, personnelIds: unmarked.map((p) => p.id) })}
            >
              <CheckCheck size={16} /> Mark {unmarked.length || 'all'} on duty
            </button>
          )}
        </div>

        {readOnly && <p className="attendance__notice">You can't mark attendance for a future date.</p>}

        {shifts.length === 0 ? (
          <p className="attendance__empty">No duty schedule covers {fmtDayKey(date)}. Operations makes the schedule.</p>
        ) : crew.length === 0 ? (
          <p className="attendance__empty">Nobody is scheduled on this batch that day.</p>
        ) : shown.length === 0 ? (
          <p className="attendance__empty">Nobody in {shift.name} is {STATUS_LABEL[filter].toLowerCase()}.</p>
        ) : (
          <ul className="attendance__list">
            {shown.map((p) => (
              <AttendanceRow
                key={`${date}-${p.id}`}
                person={p}
                entry={day[p.id]}
                readOnly={readOnly}
                target={p.id === params.get('person')}
                onStatus={(status) => markAttendance({ date, personnelId: p.id, status })}
                onNote={(note) => markAttendance({ date, personnelId: p.id, note })}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
