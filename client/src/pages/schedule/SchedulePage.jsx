import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarRange, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from 'lucide-react'
import CrewModal from './components/CrewModal.jsx'
import DayRoster from './components/DayRoster.jsx'
import ScheduleFormModal from './components/ScheduleFormModal.jsx'
import ScheduleGrid from './components/ScheduleGrid.jsx'
import { useSchedule } from '../../schedule/useSchedule.js'
import { dayKey } from '../admin/utils/attendance.js'
import { fmtAgo } from '../../utils/date.js'
import { copyCellToAll, daysBetween, fmtRange, scheduleOn, scheduleState, setBatch, setCell } from '../../utils/schedule.js'
import { useEscapeKey } from '../../utils/useEscapeKey.js'
import { useModalFocus } from '../../utils/useModalFocus.js'
import '../admin/Documents.css' // .viewtabs
import './Schedule.css'

const STATE_TAG = { current: ['Current', 'tag--ok'], upcoming: ['Upcoming', 'tag--info'], past: ['Past', 'tag--neutral'] }

function optionLabel(s) {
  const range = fmtRange(s.start, s.end)
  const title = (s.title ?? '').trim()
  if (!title || title === range || title === `Duty schedule ${range}`) return range
  return `${range} · ${title}`
}

// Duty schedules by date range. Operations makes and changes them (`canEdit`); Admin and the
// Chief see the same page read-only, with everyone's names per day.
export default function SchedulePage({ canEdit = false }) {
  const { schedules, personnel, defaultShifts, saveSchedule, removeSchedule } = useSchedule()
  const [params, setParams] = useSearchParams()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState('')
  const today = dayKey()

  useEscapeKey(() => {
    if (!deleting) setConfirmDelete(false)
  }, confirmDelete)

  // Default to the schedule covering today, else the next one, else the latest.
  const todaySchedule = scheduleOn(schedules, today)
  const fallback = todaySchedule ?? schedules.find((s) => s.start > today) ?? schedules.at(-1)
  const schedule = schedules.find((s) => s.id === params.get('id')) ?? fallback
  const deleteDialogRef = useModalFocus(Boolean(confirmDelete && schedule))
  const scheduleIdx = schedule ? schedules.findIndex((s) => s.id === schedule.id) : -1
  const prevSchedule = scheduleIdx > 0 ? schedules[scheduleIdx - 1] : null
  const nextSchedule = scheduleIdx >= 0 && scheduleIdx < schedules.length - 1 ? schedules[scheduleIdx + 1] : null
  const currentList = schedules.filter((s) => scheduleState(s, today) === 'current')
  const upcomingList = schedules.filter((s) => scheduleState(s, today) === 'upcoming')
  const pastList = schedules.filter((s) => scheduleState(s, today) === 'past').reverse()
  const [stateLabel, stateTag] = schedule ? STATE_TAG[scheduleState(schedule, today)] : ['', '']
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

  async function saveCell(ids, { everyDay } = {}) {
    let days = setCell(schedule.days, cellDate, cellShift.id, ids)
    if (everyDay) days = copyCellToAll(days, daysBetween(schedule.start, schedule.end), cellDate, cellShift.id)
    await saveSchedule({ ...schedule, days })
    closeCell()
  }

  async function saveBatch(ids) {
    await saveSchedule({ ...schedule, days: setBatch(schedule.days, daysBetween(schedule.start, schedule.end), batchShift.id, ids) })
    go({ batch: null })
  }

  async function saveForm(next) {
    const saved = await saveSchedule(next)
    setParams({ id: saved.id }, { replace: true })
  }

  function openDelete() {
    setActionError('')
    setConfirmDelete(true)
  }

  function closeDelete() {
    if (!deleting) setConfirmDelete(false)
  }

  async function remove() {
    if (deleting || !schedule) return
    setActionError('')
    setDeleting(true)
    try {
      await removeSchedule(schedule.id)
      setConfirmDelete(false)
      setParams({}, { replace: true })
    } catch (err) {
      setActionError(err instanceof Error && err.message ? err.message : "Couldn't delete schedule.")
    } finally {
      setDeleting(false)
    }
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
          <nav className="schednav" aria-label="Schedules">
            <div className="schednav__controls">
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                disabled={!prevSchedule}
                onClick={() => prevSchedule && setParams({ id: prevSchedule.id }, { replace: true })}
                aria-label="Previous schedule"
                title={prevSchedule ? fmtRange(prevSchedule.start, prevSchedule.end) : 'No earlier schedule'}
              >
                <ChevronLeft size={18} />
              </button>
              <select
                className="select schednav__select"
                value={schedule.id}
                aria-label="Select duty schedule"
                onChange={(e) => setParams({ id: e.target.value }, { replace: true })}
              >
                {currentList.length > 0 && (
                  <optgroup label="Current">
                    {currentList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {optionLabel(s)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {upcomingList.length > 0 && (
                  <optgroup label="Upcoming">
                    {upcomingList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {optionLabel(s)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {pastList.length > 0 && (
                  <optgroup label="Past (newest first)">
                    {pastList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {optionLabel(s)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                disabled={!nextSchedule}
                onClick={() => nextSchedule && setParams({ id: nextSchedule.id }, { replace: true })}
                aria-label="Next schedule"
                title={nextSchedule ? fmtRange(nextSchedule.start, nextSchedule.end) : 'No later schedule'}
              >
                <ChevronRight size={18} />
              </button>
              <span className={`tag ${stateTag}`}>{stateLabel}</span>
              {todaySchedule && todaySchedule.id !== schedule.id && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setParams({ id: todaySchedule.id }, { replace: true })}
                >
                  Current
                </button>
              )}
            </div>
            <span className="schednav__count">
              {schedules.length} {schedules.length === 1 ? 'schedule' : 'schedules'}
            </span>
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
                  <button className="btn btn--ghost" onClick={openDelete} disabled={deleting} aria-label="Delete schedule">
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

          <DayRoster
            schedule={schedule}
            day={day}
            personnel={personnel}
            today={today}
            onOpenCell={openCell}
            canEdit={canEdit}
          />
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
          defaultShifts={defaultShifts}
          today={today}
          onSave={saveForm}
          onClose={() => go({ form: null })}
        />
      )}
      {confirmDelete && schedule && (
        <div className="modal" onMouseDown={closeDelete}>
          <div
            ref={deleteDialogRef}
            className="modal__card schedule-confirm"
            onMouseDown={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="sched-delete-title"
          >
            <header className="modal__head">
              <div>
                <h2 id="sched-delete-title">Delete duty schedule?</h2>
                <p>{fmtRange(schedule.start, schedule.end)}</p>
              </div>
              <button type="button" className="modal__close" onClick={closeDelete} disabled={deleting} aria-label="Close">
                <X size={20} />
              </button>
            </header>
            <div className="schedule-confirm__body">
              <p>Delete "{schedule.title}"? Attendance for those days will show no schedule.</p>
              {actionError && <p className="form__error" role="alert">{actionError}</p>}
            </div>
            <footer className="modal__foot">
              <button type="button" className="btn btn--ghost" onClick={closeDelete} disabled={deleting}>
                Cancel
              </button>
              <button type="button" className="btn btn--danger" onClick={remove} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete schedule'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </main>
  )
}
