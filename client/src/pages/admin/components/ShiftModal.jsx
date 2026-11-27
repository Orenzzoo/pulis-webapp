import { useState } from 'react'
import { X } from 'lucide-react'
import { fmtHour, fmtHour24 } from '../utils/time.js'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import '../WorkspaceShift.css'

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const STATUS_LABEL = { 'on-duty': 'On duty', absent: 'Absent', awol: 'AWOL' }

export default function ShiftModal({ shift, shifts, personnel, onSave, onClose, workspace = false }) {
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
  const hourLabel = workspace ? fmtHour24 : fmtHour

  function addPerson() {
    if (!adding) return
    setAssign((a) => ({ ...a, [adding]: shift.id }))
    setAdding('')
  }

  function save() {
    onSave({ shiftId: shift.id, start, end, assign })
  }

  const editFields = (
    <>
        <section className="modal__times">
          <label>
            Start
            <select value={start} onChange={(e) => setStart(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>{hourLabel(h)}</option>
              ))}
            </select>
          </label>
          <label>
            End
            <select value={end} onChange={(e) => setEnd(Number(e.target.value))}>
              {HOURS.map((h) => (
                <option key={h} value={h}>{hourLabel(h)}</option>
              ))}
            </select>
          </label>
        </section>

        {workspace && <h3 id="shift-roster-title" className="shift-roster-title">Personnel assignments</h3>}
        <ul className="modal__list" aria-labelledby={workspace ? 'shift-roster-title' : undefined}>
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
          <select value={adding} onChange={(e) => setAdding(e.target.value)} aria-label={workspace ? 'Add personnel from another batch' : undefined}>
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
    </>
  )

  const card = (
    <div className={`modal__card${workspace ? ' shift-editor' : ''}`} onMouseDown={(e) => e.stopPropagation()}
      role={workspace ? undefined : 'dialog'} aria-modal={workspace ? undefined : 'true'}
      aria-labelledby={workspace ? undefined : 'shift-editor-title'}>
      <header className="modal__head" style={{ '--shift': shift.color }}>
        <div>
          <h2 id="shift-editor-title">{shift.name}</h2>
          <p>{hourLabel(start)} – {hourLabel(end)}{workspace && end <= start && ' next day'} · {staying} personnel</p>
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close"><X size={20} aria-hidden="true" /></button>
      </header>
      {workspace ? <div className="shift-editor__body">{editFields}</div> : editFields}
      <footer className="modal__foot">
        <button className="btn btn--ghost" onClick={onClose}>Cancel</button>
        <button className="btn btn--primary" onClick={save}>Save changes</button>
      </footer>
    </div>
  )

  return workspace ? (
    <WorkspaceDialog labelledBy="shift-editor-title" onClose={onClose}>{card}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{card}</div>
}
