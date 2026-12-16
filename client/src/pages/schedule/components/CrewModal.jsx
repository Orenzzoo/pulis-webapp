import { useState } from 'react'
import { Search, X } from 'lucide-react'
import { fmtHour } from '../../admin/utils/time.js'
import { batchMembers, fmtDay, weekday } from '../../../utils/schedule.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'

// Who is on one shift on one day, or (without `date`) a batch's members for the whole schedule.
// Read-only for Admin and the Chief; Operations ticks people on or off. For one day it can also
// copy the crew to every day; for the whole batch, people added join every day and people kept
// keep their days off.
export default function CrewModal({ schedule, date, shift, personnel, canEdit, onSave, onClose }) {
  const whole = !date
  const day = whole ? null : schedule.days[date] ?? {}
  const [ids, setIds] = useState(() => (whole ? batchMembers(schedule.days, shift.id) : day[shift.id] ?? []))
  const [query, setQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  useEscapeKey(saving ? null : onClose)
  const dialogRef = useModalFocus()
  // Who was in it when the window opened, listed first. Kept fixed so rows don't jump while ticking.
  const [startIds] = useState(ids)
  const otherShift = (id) =>
    schedule.shifts.find((s) => s.id !== shift.id && (whole ? batchMembers(schedule.days, s.id) : day[s.id] ?? []).includes(id))

  const crew = personnel.filter((p) => ids.includes(p.id))
  const q = query.trim().toLowerCase()
  const listed = canEdit
    ? personnel
        .filter((p) => !q || `${p.rank} ${p.name} ${p.id} ${p.unit}`.toLowerCase().includes(q))
        .sort((a, b) => Number(startIds.includes(b.id)) - Number(startIds.includes(a.id)))
    : crew
  const toggle = (id) => setIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  async function save(opts) {
    if (saving) return
    setSaveError('')
    setSaving(true)
    try {
      await onSave(ids, opts)
    } catch (err) {
      setSaveError(err instanceof Error && err.message ? err.message : "Couldn't save changes.")
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={() => !saving && onClose()}>
      <div ref={dialogRef} className="modal__card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="crew-title">
        <header className="modal__head" style={{ '--shift': shift.color }}>
          <div>
            <h2 id="crew-title">{shift.name} · {whole ? 'whole schedule' : `${weekday(date)} ${fmtDay(date)}`}</h2>
            <p>
              {fmtHour(shift.start)} – {fmtHour(shift.end)} · {crew.length} {whole ? 'members' : 'personnel'}
              {whole && canEdit && ' · people you add join every day; people you keep keep their days off'}
            </p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        {canEdit && (
          <label className="search crew__search">
            <Search size={16} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, ID or unit" aria-label="Search personnel" />
          </label>
        )}

        {listed.length === 0 ? (
          <p className="crew__empty">{canEdit ? 'Nobody matches.' : whole ? 'Nobody is in this batch.' : 'Nobody is on this shift that day.'}</p>
        ) : (
          <ul className="modal__list crew__list">
            {listed.map((p) => {
              const elsewhere = otherShift(p.id)
              return (
                <li key={p.id}>
                  {canEdit ? (
                    <label className="crew__pick">
                      <input type="checkbox" checked={ids.includes(p.id)} onChange={() => toggle(p.id)} />
                      <span className="modal__person">
                        <strong>{p.rank} {p.name}</strong>
                        <small>
                          {p.id} · {p.unit}
                          {elsewhere && !ids.includes(p.id) && ` · on ${elsewhere.name}`}
                          {elsewhere && ids.includes(p.id) && ` · moves from ${elsewhere.name}`}
                        </small>
                      </span>
                    </label>
                  ) : (
                    <span className="modal__person">
                      <strong>{p.rank} {p.name}</strong>
                      <small>{p.id} · {p.unit}</small>
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        {saveError && <p className="form__error crew__error" role="alert">{saveError}</p>}

        <footer className="modal__foot">
          {canEdit ? (
            <>
              <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Cancel</button>
              {whole ? (
                <button type="button" className="btn btn--primary" onClick={() => save()} disabled={saving}>
                  {saving ? 'Saving…' : 'Save batch'}
                </button>
              ) : (
                <>
                  <button type="button" className="btn btn--ghost" onClick={() => save({ everyDay: true })} disabled={saving}>
                    Save for every day
                  </button>
                  <button type="button" className="btn btn--primary" onClick={() => save()} disabled={saving}>
                    {saving ? 'Saving…' : `Save ${fmtDay(date)}`}
                  </button>
                </>
              )}
            </>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={onClose}>Close</button>
          )}
        </footer>
      </div>
    </div>
  )
}
