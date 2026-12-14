import { useSearchParams } from 'react-router-dom'
import { CalendarRange, Pencil, Plus, Trash2 } from 'lucide-react'
import CrewModal from './components/CrewModal.jsx'
import DayRoster from './components/DayRoster.jsx'
import ScheduleFormModal from './components/ScheduleFormModal.jsx'
import ScheduleGrid from './components/ScheduleGrid.jsx'
import { useSchedule } from '../../schedule/useSchedule.js'
import { dayKey } from '../admin/utils/attendance.js'
import { fmtAgo } from '../../utils/date.js'
import { copyCellToAll, daysBetween, fmtRange, scheduleOn, scheduleState, setBatch, setCell } from '../../utils/schedule.js'
import '../admin/Documents.css' // .viewtabs
import './Schedule.css'

const STATE_TAG = { current: ['Current', 'tag--ok'], upcoming: ['Upcoming', 'tag--info'], past: ['Past', 'tag--neutral'] }

// Duty schedules by date range. Operations makes and changes them (`canEdit`); Admin and the
// Chief see the same page read-only, with everyone's names per day.
export default function SchedulePage({ canEdit = false }) {
  const { schedules, personnel, saveSchedule, removeSchedule } = useSchedule()
  const [params, setParams] = useSearchParams()
  const today = dayKey()

  // Default to the schedule covering today, else the next one, else the latest.
  const fallback = scheduleOn(schedules, today) ?? schedules.find((s) => s.start > today) ?? schedules.at(-1)
  const schedule = schedules.find((s) => s.id === params.get('id')) ?? fallback
  const inRange = (d) => schedule && d >= schedule.start && d <= schedule.end
  const day = inRange(params.get('day')) ? params.get('day') : inRange(today) ? today : schedule?.start
  const cellShift = schedule?.shifts.find((s) => s.id === params.get('shift'))
  const cellDate = inRange(params.get('date')) ? params.get('date') : null
  const batchShift = schedule?.shifts.find((s) => s.id === params.get('batch'))
  const form = canEdit ? params.get('form') : null

  const go = (change) => {
    const next = { ...(schedule && { id: schedule.id }), ...(day && { day }), ...change }
    Object.keys(next).forEach((k) => next[k] == null && delete next[k])
    setParams(next, { replace: true })
  }
  const openCell = (date, shift) => go({ date, shift })
  const closeCell = () => go({ date: null, shift: null })

  function saveCell(ids, { everyDay } = {}) {
    let days = setCell(schedule.days, cellDate, cellShift.id, ids)
    if (everyDay) days = copyCellToAll(days, daysBetween(schedule.start, schedule.end), cellDate, cellShift.id)
    saveSchedule({ ...schedule, days })
    closeCell()
  }

  function saveBatch(ids) {
    saveSchedule({ ...schedule, days: setBatch(schedule.days, daysBetween(schedule.start, schedule.end), batchShift.id, ids) })
    go({ batch: null })
  }

  function saveForm(next) {
    const saved = saveSchedule(next)
    setParams({ id: saved.id }, { replace: true })
  }

  function remove() {
    if (!window.confirm(`Delete "${schedule.title}"? Attendance for those days will show no schedule.`)) return
    removeSchedule(schedule.id)
    setParams({}, { replace: true })
  }

  return (
    <main className="schedule-page">
      <header className="page-head">
        <div>
          <h1>Duty schedule</h1>
          <p>
            {canEdit
              ? 'Make the duty schedule for each 15-day to one-month period. Admin takes attendance from it.'
              : 'Who is on duty each day, from the schedule Operations makes.'}
          </p>
        </div>
        {canEdit && (
          <div className="page-head__actions">
            <button className="btn btn--primary" onClick={() => go({ form: 'new' })}>
              <Plus size={16} /> New schedule
            </button>
          </div>
        )}
      </header>

      {schedules.length === 0 ? (
        <section className="card schedule-page__empty">
          <CalendarRange size={28} />
          <p>{canEdit ? 'No duty schedule yet. Make one for the coming period.' : 'Operations has not made a duty schedule yet.'}</p>
        </section>
      ) : (
        <>
          <nav className="viewtabs" aria-label="Schedules">
            {schedules.map((s) => {
              const [label, tag] = STATE_TAG[scheduleState(s, today)]
              return (
                <button key={s.id} className={s.id === schedule.id ? 'is-active' : ''} onClick={() => setParams({ id: s.id }, { replace: true })}>
                  {fmtRange(s.start, s.end)} <span className={`tag ${tag}`}>{label}</span>
                </button>
              )
            })}
          </nav>

          <section className="card schedule-page__main">
            <header className="schedule-page__head">
              <div>
                <h2 className="card__title">{schedule.title}</h2>
                <p>
                  {fmtRange(schedule.start, schedule.end)} · {daysBetween(schedule.start, schedule.end).length} days · updated by{' '}
                  {schedule.updatedBy} {fmtAgo(schedule.updatedAt)}
                </p>
              </div>
              {canEdit && (
                <div className="schedule-page__actions">
                  <button className="btn btn--ghost" onClick={() => go({ form: 'edit' })}>
                    <Pencil size={16} /> Dates and shifts
                  </button>
                  <button className="btn btn--ghost" onClick={remove} aria-label="Delete schedule">
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </header>
            <ScheduleGrid schedule={schedule} today={today} day={day} onPickDay={(d) => go({ day: d })} onOpenCell={openCell} onOpenBatch={(id) => go({ batch: id })} />
            <p className="schedule-page__hint">
              {canEdit
                ? 'Click a batch name to change who is in it for the whole schedule, or a number to change one day.'
                : 'Click a batch name to see its members, a day to see its names, or a number to see that shift.'}
            </p>
          </section>

          <DayRoster schedule={schedule} day={day} personnel={personnel} today={today} onOpenCell={openCell} />
        </>
      )}

      {cellShift && cellDate && (
        <CrewModal
          key={`${cellDate}-${cellShift.id}`}
          schedule={schedule}
          date={cellDate}
          shift={cellShift}
          personnel={personnel}
          canEdit={canEdit}
          onSave={saveCell}
          onClose={closeCell}
        />
      )}
      {batchShift && (
        <CrewModal
          key={`batch-${batchShift.id}`}
          schedule={schedule}
          shift={batchShift}
          personnel={personnel}
          canEdit={canEdit}
          onSave={saveBatch}
          onClose={() => go({ batch: null })}
        />
      )}
      {form && (
        <ScheduleFormModal
          schedule={form === 'edit' ? schedule : null}
          schedules={schedules}
          today={today}
          onSave={saveForm}
          onClose={() => go({ form: null })}
        />
      )}
    </main>
  )
}
