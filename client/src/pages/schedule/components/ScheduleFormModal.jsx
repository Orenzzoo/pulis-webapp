import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import { fmtHour } from '../../admin/utils/time.js'
import { daysBetween, fitDays, fmtRange, MAX_DAYS, MIN_DAYS, rangeProblem, startingDays } from '../../../utils/schedule.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import { nextShift, SHIFT_COLORS, suggestRange } from '../utils/scheduleForm.js'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

// New schedule or change an existing one's dates and shifts. A new schedule starts from the last
// day of the one before it, repeated, so only the changes need picking. Changing dates keeps the
// days still in range.
export default function ScheduleFormModal({ schedule, schedules, defaultShifts = [], today, onSave, onClose }) {
  const editing = Boolean(schedule)
  const previous = schedules.filter((s) => s.id !== schedule?.id).at(-1)
  const [range] = useState(() => (editing ? [schedule.start, schedule.end] : suggestRange(schedules, today)))
  const [title, setTitle] = useState(schedule?.title ?? '')
  const [start, setStart] = useState(range[0])
  const [end, setEnd] = useState(range[1])
  const [shifts, setShifts] = useState(() => structuredClone(schedule?.shifts ?? previous?.shifts ?? defaultShifts))
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  useEscapeKey(saving ? null : onClose)
  const dialogRef = useModalFocus()

  const problem = rangeProblem(start, end, schedules, schedule?.id)
  const shiftProblem =
    shifts.length === 0
      ? 'Add at least one shift.'
      : shifts.some((s) => !s.name.trim())
        ? 'Every shift needs a name.'
        : shifts.some((s) => s.start === s.end)
          ? 'A shift cannot start and end at the same hour.'
          : ''

  const setShift = (id, change) => setShifts((list) => list.map((s) => (s.id === id ? { ...s, ...change } : s)))

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    if (problem || shiftProblem || saving) return
    const dates = daysBetween(start, end)
    const ids = new Set(shifts.map((s) => s.id))
    const base = editing ? fitDays(schedule.days, dates) : startingDays(dates, previous?.days[previous.end])
    // Drop shifts that were removed, and give new shifts an empty crew.
    const days = Object.fromEntries(
      Object.entries(base).map(([d, day]) => [
        d,
        Object.fromEntries(shifts.map((s) => [s.id, ids.has(s.id) ? day[s.id] ?? [] : []])),
      ]),
    )
    const cleanShifts = shifts.map((s) => ({ ...s, name: s.name.trim() }))
    setSaveError('')
    setSaving(true)
    try {
      await onSave({ ...schedule, title: title.trim() || `Duty schedule ${fmtRange(start, end)}`, start, end, shifts: cleanShifts, days })
    } catch (err) {
      setSaveError(err instanceof Error && err.message ? err.message : "Couldn't save schedule.")
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={() => !saving && onClose()}>
      <form ref={dialogRef} className="modal__card" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="schedform-title">
        <header className="modal__head">
          <div>
            <h2 id="schedform-title">{editing ? 'Dates and shifts' : 'New duty schedule'}</h2>
            <p>One schedule covers {MIN_DAYS} days up to a month ({MAX_DAYS} days).</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label>
            <span>Title <span className="form__opt">(optional)</span></span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Duty schedule December 1–15" />
          </label>
          <div className="form__row">
            <label className={tried && problem ? 'is-invalid' : ''}>
              First day
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </label>
            <label className={tried && problem ? 'is-invalid' : ''}>
              Last day
              <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} />
            </label>
          </div>
          {start && end && end >= start && <p className="schedform__days">{daysBetween(start, end).length} days</p>}
          {tried && problem && <p className="form__error">{problem}</p>}

          <fieldset className="schedform__shifts">
            <legend>Shifts</legend>
            {shifts.map((s) => (
              <div key={s.id} className="schedform__shift" style={{ '--shift': s.color }}>
                <i aria-hidden="true" />
                <input value={s.name} onChange={(e) => setShift(s.id, { name: e.target.value })} aria-label="Shift name" placeholder="Shift name" />
                <select value={s.start} onChange={(e) => setShift(s.id, { start: Number(e.target.value) })} aria-label={`${s.name} starts`}>
                  {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
                </select>
                <span aria-hidden="true">to</span>
                <select value={s.end} onChange={(e) => setShift(s.id, { end: Number(e.target.value) })} aria-label={`${s.name} ends`}>
                  {HOURS.map((h) => <option key={h} value={h}>{fmtHour(h)}</option>)}
                </select>
                <button type="button" className="btn btn--ghost btn--icon" onClick={() => setShifts((l) => l.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.name}`}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <button type="button" className="btn btn--ghost" onClick={() => setShifts((l) => [...l, nextShift(l, SHIFT_COLORS)])}>
              <Plus size={16} /> Add shift
            </button>
            {tried && shiftProblem && <p className="form__error">{shiftProblem}</p>}
          </fieldset>
          {!editing && previous && (
            <p className="schedform__hint">Each day starts with who was on duty on the last day of "{previous.title}". Change the days that differ after saving.</p>
          )}
          {saveError && <p className="form__error" role="alert">{saveError}</p>}
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create schedule'}
          </button>
        </footer>
      </form>
    </div>
  )
}
