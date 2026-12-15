import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useRecords } from '../records/useRecords.js'
import RouteStepper from './RouteStepper.jsx'
import { CHIEF_STOP, previewSteps } from '../utils/routes.js'
import '../styles/routes.css'

// Part of the upload form: how the document gets reviewed. Three choices:
//   Admin review (no path), straight to the Chief for signature, or through departments in
//   order (Chief optionally signing last). `value` is the list of stops; `on` false = Admin review.
const MODES = [
  { id: 'review', label: 'Admin review', sub: 'Admin checks and releases it' },
  { id: 'chief', label: 'Straight to the Chief', sub: 'For the Chief to sign' },
  { id: 'path', label: 'Through departments', sub: 'Each one approves in order' },
]
// Admin doesn't review its own uploads: the first choice files it as released instead.
const ADMIN_OWN = { id: 'review', label: 'File it now', sub: 'Saved as released, no review needed' }

export default function RoutePicker({ department, on, onToggle, value, onChange, error }) {
  const { departments } = useRecords()
  const [pick, setPick] = useState('')
  const [mode, setMode] = useState(!on ? 'review' : value.length === 1 && value[0] === CHIEF_STOP ? 'chief' : 'path')

  const chiefLast = value.at(-1) === CHIEF_STOP
  const depts = chiefLast ? value.slice(0, -1) : value
  const choices = departments.filter((d) => d !== department && !depts.includes(d))
  const emit = (list, chief = chiefLast) => onChange(chief ? [...list, CHIEF_STOP] : list)

  function choose(next) {
    setMode(next)
    onToggle(next !== 'review')
    onChange(next === 'chief' ? [CHIEF_STOP] : [])
  }

  function add() {
    if (!pick) return
    emit([...depts, pick])
    setPick('')
  }

  function move(i, by) {
    const list = [...depts]
    const [item] = list.splice(i, 1)
    list.splice(i + by, 0, item)
    emit(list)
  }

  return (
    <fieldset className="routepick">
      <legend className="routepick__legend">How should it be reviewed?</legend>
      <div className="routepick__modes" role="radiogroup" aria-label="How should it be reviewed?">
        {(department === 'Admin Dept' ? [ADMIN_OWN, ...MODES.slice(1)] : MODES).map((m) => (
          <label key={m.id} className={`routepick__mode ${mode === m.id ? 'is-on' : ''}`}>
            <input type="radio" name="review-mode" checked={mode === m.id} onChange={() => choose(m.id)} />
            <span>
              <strong>{m.label}</strong>
              <small>{m.sub}</small>
            </span>
          </label>
        ))}
      </div>

      {mode === 'path' && (
        <div className="routepick__body">
          {depts.length > 0 && (
            <ol className="routepick__stops">
              {depts.map((d, i) => (
                <li key={d}>
                  <span className="routepick__num">{i + 1}</span>
                  <span className="routepick__name">{d}</span>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${d} up`}>
                    <ArrowUp size={15} />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === depts.length - 1} aria-label={`Move ${d} down`}>
                    <ArrowDown size={15} />
                  </button>
                  <button type="button" onClick={() => emit(depts.filter((x) => x !== d))} aria-label={`Remove ${d}`}>
                    <X size={15} />
                  </button>
                </li>
              ))}
            </ol>
          )}

          <div className="routepick__add">
            <select value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Department to add">
              <option value="">{choices.length ? 'Add a department…' : 'Every department is on the path'}</option>
              {choices.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <button type="button" className="btn btn--ghost" onClick={add} disabled={!pick}>
              <Plus size={15} /> Add
            </button>
          </div>

          <label className="form__check">
            <input type="checkbox" checked={chiefLast} onChange={(e) => emit(depts, e.target.checked)} />
            <span>Chief of Police signs last</span>
          </label>
        </div>
      )}

      {error && <p className="form__error">{error}</p>}
      {on && value.length > 0 && (
        <div className="routepick__preview">
          <small>How it will travel</small>
          <RouteStepper steps={previewSteps(department, value)} />
        </div>
      )}
    </fieldset>
  )
}
