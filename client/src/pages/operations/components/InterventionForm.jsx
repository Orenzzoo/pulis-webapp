import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import AddSector from './AddSector.jsx'
import NameChips from '../../../components/NameChips.jsx'
import { blankForm, defaultInformation, formToReport, validateForm } from '../utils/interventions.js'

// The whole report on one page: type, check the preview, log it.
// Controlled by the page (`onChange` is its setState), which also shows the live group-chat preview.
export default function InterventionForm({ value: f, onChange, sectors, activities, roster, onAddSector, onSave }) {
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const errors = validateForm(f)
  const err = (key) => tried && errors[key]

  // Functional update so quick successive edits never overwrite each other.
  const update = (patch) => {
    setSubmitError('')
    onChange((cur) => ({ ...cur, ...patch }))
  }
  const set = (key) => (e) => update({ [key]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    setSubmitError('')
    if (Object.values(errors).some(Boolean)) {
      // Jump to the first problem once the error styles have rendered.
      const formEl = e.currentTarget
      requestAnimationFrame(() => formEl.querySelector('.is-invalid input, .is-invalid select, .is-invalid button')?.focus())
      return
    }
    setSaving(true)
    try {
      await onSave(formToReport(f))
      setTried(false)
    } catch (err) {
      setSubmitError(err?.message || 'Could not log intervention.')
    } finally {
      setSaving(false)
    }
  }

  const field = (key, label, input, hint) => (
    <label className={err(key) ? 'is-invalid' : ''}>
      {label}
      {input}
      {err(key) ? <em>{errors[key]}</em> : hint && <small>{hint}</small>}
    </label>
  )
  const optional = (label) => <span>{label} <span className="form__opt">(optional)</span></span>

  return (
    <form className="card opsform" onSubmit={submit} noValidate>
      <datalist id="roster-names">
        {roster.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <section>
        <h2 className="opsform__title"><span>1</span> When and where</h2>
        <div className="form form--grid">
          {field('date', 'Date', <input type="date" value={f.date} onChange={set('date')} />)}
          {field('time', 'Time out', <input type="time" value={f.time} onChange={set('time')} />)}
          <div className={`form__wide ${err('sector') ? 'is-invalid' : ''}`}>
            <span className="form__label">Sector</span>
            <div className={`sectorpick ${err('sector') ? 'is-invalid' : ''}`} role="radiogroup" aria-label="Sector">
              {sectors.map((s) => (
                <button
                  type="button"
                  key={s}
                  role="radio"
                  aria-checked={f.sector === s}
                  className={f.sector === s ? 'is-active' : ''}
                  onClick={() => update({ sector: s })}
                >
                  {s}
                </button>
              ))}
              <AddSector
                className="sectorpick__add"
                label="Add"
                sectors={sectors}
                onAdd={async (s) => {
                  await onAddSector(s)
                  update({ sector: s })
                }}
              />
              <input
                className="sectorpick__sub"
                value={f.subSector}
                onChange={set('subSector')}
                maxLength={2}
                placeholder="Sub"
                aria-label="Sub-sector letter (optional)"
              />
            </div>
            {err('sector') ? <em className="form__error">{errors.sector}</em> : <small className="form__hint">Add a sub-sector letter if any, like 3B.</small>}
          </div>
          {field('activity', 'Activity', (
            <select value={f.activity} onChange={set('activity')}>
              <option value="">Select…</option>
              {activities.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          ))}
          {f.activity === 'Other'
            ? field('activity', 'What activity?', <input value={f.otherActivity} onChange={set('otherActivity')} />)
            : <span className="form__spacer" />}
          <div className="form__wide">
            {field('location', 'Location / route', (
              <input value={f.location} onChange={set('location')} placeholder="e.g. Brgy. Muzon East to Muzon West" />
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="opsform__title"><span>2</span> Team</h2>
        <div className="form form--grid">
          {field('commander', 'Sector commander / supervisor', (
            <input value={f.commander} onChange={set('commander')} placeholder="Rank and name" list="roster-names" />
          ), 'Printed at the top of the report.')}
          {field('teamLeader', 'Team leader', (
            <input value={f.teamLeader} onChange={set('teamLeader')} placeholder="Rank and name" list="roster-names" />
          ))}
          {field('dutyGroup', optional('Duty group'), <input value={f.dutyGroup} onChange={set('dutyGroup')} placeholder="e.g. Duty M3 B" />)}
          {field('mobile', optional('Mobile unit'), <input value={f.mobile} onChange={set('mobile')} placeholder="e.g. MPU 111" />)}
          <div className={`form__wide ${err('patrollers') ? 'is-invalid' : ''}`}>
            <span className="form__label">Patrollers</span>
            <NameChips
              label="Add patroller"
              value={f.patrollers}
              onChange={(patrollers) => update({ patrollers })}
              suggestions={roster}
              invalid={err('patrollers')}
            />
            {err('patrollers') ? <em className="form__error">{errors.patrollers}</em> : <small className="form__hint">Type a name and press Enter. Add as many as went out.</small>}
          </div>
        </div>
      </section>

      <section>
        <h2 className="opsform__title"><span>3</span> Information</h2>
        <div className="form">
          <label>
            {optional('Details')}
            <textarea
              rows={6}
              value={f.information}
              onChange={set('information')}
              placeholder={defaultInformation(formToReport(f))}
            />
            <small>Leave blank to use the standard wording shown in grey. Type here if this one was different.</small>
          </label>
          {f.information && (
            <button type="button" className="btn btn--ghost btn--sm opsform__reset" onClick={() => update({ information: '' })}>
              <RotateCcw size={14} /> Use standard wording
            </button>
          )}
        </div>
      </section>

      <footer className="opsform__foot">
        {submitError ? (
          <p className="form__error" role="alert">{submitError}</p>
        ) : (
          tried && Object.values(errors).some(Boolean) && <p className="form__error">Fill in the highlighted fields.</p>
        )}
        <span className="modal__spacer" />
        <button type="button" className="btn btn--ghost" disabled={saving} onClick={() => {
          setTried(false)
          setSubmitError('')
          onChange(blankForm(f.commander))
        }}>Clear</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Logging…' : 'Log intervention'}
        </button>
      </footer>
    </form>
  )
}
