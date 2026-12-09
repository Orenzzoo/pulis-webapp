import { useState } from 'react'
import { X } from 'lucide-react'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { fmtHour } from '../utils/time.js'
import { STATUS_LABEL } from '../utils/attendance.js'

const HOURS = Array.from({ length: 24 }, (_, h) => h)

export default function ShiftModal({ shift, shifts, personnel, onSave, onClose }) {
  useEscapeKey(onClose)
  const [start, setStart] = useState(shift.start)
  const [end, setEnd] = useState(shift.end)
  // personnel id -> shift id, only for people currently in this shift
  const [assign, setAssign] = useState(() =>
    Object.fromEntries(personnel.filter((p) => p.shiftId === shift.id).map((p) => [p.id, shift.id])),
  )
  const [adding, setAdding] = useState('')

  const crew = personnel.filter((p) => p.id in assign)
  const others = personnel.filter((p) => !(p.id in assign))
  const staying = crew.filter((p) => assign[p.id] === shift.id).length

  function addPerson() {
    if (!adding) return
    setAssign((a) => ({ ...a, [adding]: shift.id }))
    setAdding('')
  }

  const sameHour = start === end

  function save() {
    if (sameHour) return
    onSave({ shiftId: shift.id, start, end, assign })
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="shift-modal-title">
        <header className="modal__head" style={{ '--shift': shift.color }}>
          <div>
            <h2 id="shift-modal-title">{shift.name}</h2>
            <p>
              {fmtHour(start)} – {fmtHour(end)} · {staying} personnel
            </p>
          </div>
          <button className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <section className="modal__times">
          <label>
            Start
            <select value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>{fmtHour(h)}</option>
              ))}
            </select>
          </label>
          <label>
            End
            <select value={end} onChange={(e) => setEnd(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>{fmtHour(h)}</option>
              ))}
            </select>
          </label>
        </section>

        <ul className="modal__list">
          {crew.map((p) => (
            <li key={p.id} className={assign[p.id] !== shift.id ? 'is-moving' : ''}>
              <div className="modal__person">
                <strong>{p.rank} {p.name}</strong>
                <small>{p.id} · {p.unit}</small>
              </div>
              <span className={`badge badge--${p.status}`}>{STATUS_LABEL[p.status]}</span>
              <select
                value={assign[p.id]}
                onChange={(e) => setAssign((a) => ({ ...a, [p.id]: e.target.value }))}
                aria-label={`Shift for ${p.name}`}
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id === shift.id ? 'Keep here' : `Move to ${s.name}`}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>

        <div className="modal__add">
          <select value={adding} onChange={(e) => setAdding(e.target.value)} aria-label="Add personnel from another batch">
            <option value="">Add personnel from another batch…</option>
            {others.map((p) => (
              <option key={p.id} value={p.id}>
                {p.rank} {p.name} ({shifts.find((s) => s.id === p.shiftId)?.name})
              </option>
            ))}
          </select>
          <button className="btn btn--ghost" onClick={addPerson} disabled={!adding}>
            Add
          </button>
        </div>

        {sameHour && <p className="form__error modal__failed" role="alert">Start and end times must be different.</p>}
        <footer className="modal__foot">
          <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" onClick={save} disabled={sameHour}>Save changes</button>
        </footer>
      </div>
    </div>
  )
}
