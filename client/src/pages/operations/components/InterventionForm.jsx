import { cloneElement, useId, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import AddSector from './AddSector.jsx'
import NameChips from '../../../components/NameChips.jsx'
import { blankForm, defaultInformation, formToReport, validateForm } from '../utils/interventions.js'

// The whole report on one page: type, check the preview, log it.
// Controlled by the page (`onChange` is its setState), which also shows the live group-chat preview.
export default function InterventionForm({ value: f, onChange, sectors, activities, roster, onAddSector, onSave, workspace }) {
  const [tried, setTried] = useState(false)
  const [patrollerInputKey, setPatrollerInputKey] = useState(0)
  const formId = useId()
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const errors = validateForm(f)
  const err = (key) => tried && errors[key]
  const invalid = Object.values(errors).some(Boolean)
  const Heading = workspace ? 'h3' : 'h2'
  const sectorError = err('sector')
  const sectorMessageId = `${formId}-sector`
  const sectorMessage = sectorError && <em id={sectorMessageId} className="form__error">{sectorError}</em>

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
    if (invalid) {
      // Jump to the first problem once the error styles have rendered.
      const formEl = e.currentTarget
      requestAnimationFrame(() => {
        formEl.querySelector('.is-invalid :is(input, select), [role="radiogroup"][aria-invalid="true"] :is(input[type="radio"], [role="radio"])')?.focus()
      })
      return
    }
    setSaving(true)
    try {
      await onSave(formToReport(f))
      setTried(false)
      setPatrollerInputKey((key) => key + 1)
    } catch (err) {
      setSubmitError(err?.message || 'Could not log intervention.')
    } finally {
      setSaving(false)
    }
  }

  function field(key, label, input, hint, control = key) {
    const id = `${formId}-${control}`
    const message = err(key) ? <em id={id}>{errors[key]}</em> : hint && <small id={id}>{hint}</small>
    return (
      <label className={err(key) ? 'is-invalid' : ''}>
        <span id={`${id}-label`}>{label}</span>
        {cloneElement(input, {
          'aria-labelledby': `${id}-label`,
          'aria-invalid': Boolean(err(key)),
          'aria-required': key in errors ? true : undefined,
          'aria-describedby': message ? id : undefined,
        })}
        {message}
      </label>
    )
  }
  const optional = (label) => <span>{label} <span className="form__opt">(optional)</span></span>
  const addSector = (label) => (
    <AddSector className="sectorpick__add" label={label} sectors={sectors} onAdd={async (sector) => {
      await onAddSector(sector)
      update({ sector })
    }} />
  )

  return (
    <form className="card opsform" onSubmit={submit} noValidate>
      {workspace && (
        <header className="ops-editor-head">
          <h2>Log a departure</h2>
          <p>Enter the team’s details to prepare a report for the group chat.</p>
        </header>
      )}
      <datalist id="roster-names">
        {roster.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <section>
        <Heading className="opsform__title">{!workspace && <span>1</span>} {workspace ? 'Departure details' : 'When and where'}</Heading>
        <div className="form form--grid">
          {field('date', 'Date', <input type="date" value={f.date} onChange={set('date')} />)}
          {field('time', workspace ? 'Departure time' : 'Time out', <input type="time" value={f.time} onChange={set('time')} />)}
          <div className="form__wide">
            {!workspace && <span className="form__label">Sector</span>}
            {workspace ? (
              <div className="ops-sector-controls">
                <div className="ops-sector-group">
                  <span id={`${formId}-sector-label`} className="form__label">Sector</span>
                  <div className="ops-sector-choices">
                    <div className="ops-sector-options" role="radiogroup" aria-labelledby={`${formId}-sector-label`}
                      aria-required="true" aria-invalid={Boolean(sectorError)} aria-describedby={sectorError ? sectorMessageId : undefined}>
                      {sectors.map((sector) => (
                        <label key={sector}>
                          <input type="radio" name={`${formId}-sector-choice`} value={sector} checked={f.sector === sector} onChange={set('sector')} />
                          <span>{sector}</span>
                        </label>
                      ))}
                    </div>
                    {addSector('Add sector')}
                  </div>
                  {sectorMessage}
                </div>
                <label className="ops-subsector">
                  {optional('Sub-sector')}
                  <input value={f.subSector} onChange={set('subSector')} maxLength={2} placeholder="e.g. B" />
                </label>
              </div>
            ) : (
              <>
                <div className="sectorpick">
                  <div className="sectorpick__options" role="radiogroup" aria-label="Sector"
                    aria-required="true" aria-invalid={Boolean(sectorError)} aria-describedby={sectorMessageId}>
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
                  </div>
                  {addSector('Add')}
                  <input
                    className="sectorpick__sub"
                    value={f.subSector}
                    onChange={set('subSector')}
                    maxLength={2}
                    placeholder="Sub"
                    aria-label="Sub-sector letter (optional)"
                  />
                </div>
                {sectorMessage || <small id={sectorMessageId} className="form__hint">Add a sub-sector letter if any, like 3B.</small>}
              </>
            )}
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
            ? field('activity', workspace ? 'Activity name' : 'What activity?', <input value={f.otherActivity} onChange={set('otherActivity')} />, null, 'other-activity')
            : <span className="form__spacer" />}
          <div className="form__wide">
            {field('location', 'Location / route', (
              <input value={f.location} onChange={set('location')} placeholder="e.g. Brgy. Muzon East to Muzon West" />
            ))}
          </div>
        </div>
      </section>

      <section>
        <Heading className="opsform__title">{!workspace && <span>2</span>} Team</Heading>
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
              key={patrollerInputKey}
              label="Add patroller"
              value={f.patrollers}
              onChange={(patrollers) => update({ patrollers })}
              suggestions={roster}
              invalid={err('patrollers')}
              describedBy={`${formId}-patrollers`}
            />
            {err('patrollers') ? <em id={`${formId}-patrollers`} className="form__error">{errors.patrollers}</em> : (
              <small id={`${formId}-patrollers`} className="form__hint">{workspace ? 'Type a name, then press Enter or choose Add.' : 'Type a name and press Enter. Add as many as went out.'}</small>
            )}
          </div>
        </div>
      </section>

      <section>
        <Heading className="opsform__title">{!workspace && <span>3</span>} {workspace ? 'Report wording' : 'Information'}</Heading>
        <div className="form">
          <label>
            <span id={`${formId}-wording-label`}>{optional(workspace ? 'Custom wording' : 'Details')}</span>
            <textarea
              aria-labelledby={`${formId}-wording-label`}
              aria-describedby={`${formId}-wording-hint`}
              rows={workspace ? 3 : 6}
              value={f.information}
              onChange={set('information')}
              placeholder={defaultInformation(formToReport(f))}
            />
            <small id={`${formId}-wording-hint`}>{workspace ? 'Leave blank to use the standard wording in the live preview.' : 'Leave blank to use the standard wording shown in grey. Type here if this one was different.'}</small>
          </label>
          {f.information && (
            <button type="button" className="btn btn--ghost btn--sm opsform__reset" onClick={() => update({ information: '' })}>
              <RotateCcw size={14} /> Use standard wording
            </button>
          )}
        </div>
      </section>

      <footer className="opsform__foot">
        {submitError && <p className="form__error" role="alert">{submitError}</p>}
        {tried && invalid && <p className="form__error" role="alert">Fill in the highlighted fields.</p>}
        <span className="modal__spacer" />
        <button type="button" className="btn btn--ghost" disabled={saving} onClick={() => {
          setTried(false)
          setSubmitError('')
          setPatrollerInputKey((key) => key + 1)
          onChange(blankForm(f.commander))
        }}>{workspace ? 'Clear form' : 'Clear'}</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Logging…' : workspace ? 'Log departure' : 'Log intervention'}</button>
      </footer>
    </form>
  )
}
