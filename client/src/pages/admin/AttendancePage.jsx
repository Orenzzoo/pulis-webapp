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
  filteredCrew,
  fmtDayKey,
  isValidKey,
  keepOnChange,
  NOT_MARKED,
  STATUS_LABEL,
  statusOn,
} from './utils/attendance.js'
import './Requests.css' // .toolbar
import './Documents.css' // .viewtabs
import './Attendance.css'

const STATUS_IDS = [...ATTENDANCE_STATUSES.map((s) => s.id), NOT_MARKED]
const BATCH_DROPDOWN_THRESHOLD = 6

// Roll call: pick a date and a batch, then set each person's status for that day. Who is on
// each batch that day comes from Operations' duty schedule.
export default function AttendancePage() {
  const { schedules, personnel, attendance, attendanceError, today, markAttendance, markAllOnDuty } = useAdminStore()
  const [params, setParams] = useSearchParams()
  const [markingAll, setMarkingAll] = useState(false)
  const [actionError, setActionError] = useState('')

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
    setParams(next, { replace: true })
  }

  const crew = useMemo(() => personnel.filter((p) => onDay[p.id] === shiftId), [personnel, onDay, shiftId])
  const day = attendance[date] ?? {}
  const counts = useMemo(() => countStatuses(attendance, date, crew), [attendance, date, crew])
  const unmarked = useMemo(() => crew.filter((p) => statusOn(attendance, date, p.id) === NOT_MARKED), [attendance, date, crew])
  // Under a status filter the rows follow current attendance (records that load or change later
  // appear), and anyone changed away from that status during this roll call stays in view until
  // the filter, date or batch changes. Clearing the filter forgets them, so choosing it again
  // starts fresh.
  const filterKey = filter ? `${date}|${shiftId}|${filter}` : null
  const [kept, setKept] = useState({ key: null, ids: [] })
  if (kept.key !== filterKey) setKept({ key: filterKey, ids: [] })
  const keptIds = kept.key === filterKey ? kept.ids : []
  const keep = (personnelIds) =>
    setKept((current) => ({ key: filterKey, ids: keepOnChange(current.key === filterKey ? current.ids : [], attendance, date, filter, personnelIds) }))
  const shiftIdx = shifts.findIndex((s) => s.id === shift.id)
  const prevShift = shiftIdx > 0 ? shifts[shiftIdx - 1] : null
  const nextShift = shiftIdx >= 0 && shiftIdx < shifts.length - 1 ? shifts[shiftIdx + 1] : null
  const batchMeta = useMemo(
    () =>
      shifts.map((s) => ({
        ...s,
        left: personnel.filter((p) => onDay[p.id] === s.id && statusOn(attendance, date, p.id) === NOT_MARKED).length,
      })),
    [shifts, personnel, onDay, attendance, date],
  )
  const shown = filteredCrew(crew, attendance, date, filter, keptIds)
  const bannerError = actionError || attendanceError

  async function handleMark(change) {
    setActionError('')
    if (change.status) keep([change.personnelId])
    try {
      await markAttendance(change)
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : "Couldn't save attendance.")
    }
  }

  async function handleMarkAll() {
    if (markingAll || unmarked.length === 0) return
    setActionError('')
    keep(unmarked.map((p) => p.id))
    setMarkingAll(true)
    try {
      await markAllOnDuty({ date, personnelIds: unmarked.map((p) => p.id) })
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : "Couldn't mark batch on duty.")
    } finally {
      setMarkingAll(false)
    }
  }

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

      {batchMeta.length > BATCH_DROPDOWN_THRESHOLD ? (
        <nav className="attendance__batchnav" aria-label="Batches">
          <div className="attendance__batchcontrols">
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              disabled={!prevShift}
              onClick={() => prevShift && select({ batch: prevShift.id })}
              aria-label="Previous batch"
            >
              <ChevronLeft size={18} />
            </button>
            <select
              className="select attendance__batchselect"
              value={shift.id}
              aria-label="Select batch"
              onChange={(e) => select({ batch: e.target.value })}
            >
              {batchMeta.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}{s.left > 0 && !readOnly ? ` · ${s.left} not marked` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--ghost btn--icon"
              disabled={!nextShift}
              onClick={() => nextShift && select({ batch: nextShift.id })}
              aria-label="Next batch"
            >
              <ChevronRight size={18} />
            </button>
            {unmarked.length > 0 && !readOnly && (
              <span className="tag tag--danger">{unmarked.length} not marked</span>
            )}
          </div>
          <span className="attendance__batchcount">{batchMeta.length} batches</span>
        </nav>
      ) : (
        <nav className="viewtabs" aria-label="Batches">
          {batchMeta.map((s) => (
            <button key={s.id} className={s.id === shift.id ? 'is-active' : ''} onClick={() => select({ batch: s.id })}>
              {s.name}
              {s.left > 0 && !readOnly && <span className="is-alert" title={`${s.left} not marked`}>{s.left}</span>}
            </button>
          ))}
        </nav>
      )}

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
              disabled={unmarked.length === 0 || markingAll}
              onClick={handleMarkAll}
            >
              <CheckCheck size={16} /> {markingAll ? 'Marking…' : `Mark ${unmarked.length || 'all'} on duty`}
            </button>
          )}
        </div>

        {bannerError && <p className="form__error attendance__error" role="alert">{bannerError}</p>}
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
                onStatus={(status) => handleMark({ date, personnelId: p.id, status })}
                onNote={(note) => handleMark({ date, personnelId: p.id, note })}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
