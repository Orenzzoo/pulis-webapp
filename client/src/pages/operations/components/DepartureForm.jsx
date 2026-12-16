import { cloneElement, useEffect, useId, useRef, useState } from 'react'
import { RotateCcw, X } from 'lucide-react'
import AddSector from './AddSector.jsx'
import MessageBox from '../../../components/MessageBox.jsx'
import NameChips from '../../../components/NameChips.jsx'
import { manilaDayKey, manilaTimeInput } from '../utils/manilaTime.js'
import { defaultInformation, formToReport, loginMessage, validateForm } from '../utils/interventions.js'

// "Log departure" in the Concept B inspector. The fields are the page's draft (`form`), so closing
// the panel keeps them; `busy` and `error` come from the tab-wide lock, so a save that is still
// running after the panel was closed and reopened shows here as running.
export default function DepartureForm({
  form: f, patrollerInput, update, onPatrollerInput, sectors, activities, roster, station,
  onAddSector, busy, error, onSubmit, onClear, onClose,
}) {
  const id = useId()
  const formRef = useRef(null)
  const [tried, setTried] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const clearButton = useRef(null)
  const keepButton = useRef(null)
  const wording = useRef(null)
  const asked = useRef(false)
  const [attempts, setAttempts] = useState(0)

  // After each submit with problems, focus the first one once the error styles have rendered.
  useEffect(() => {
    if (!attempts) return
    formRef.current?.querySelector('[aria-invalid="true"]:is(input, select), [role="radiogroup"][aria-invalid="true"] input')?.focus()
  }, [attempts])

  // The question replaces the buttons, so focus goes to its safe answer, and back to Clear form after.
  useEffect(() => {
    if (confirmClear) {
      asked.current = true
      keepButton.current?.focus()
    } else if (asked.current) {
      asked.current = false
      clearButton.current?.focus()
    }
  }, [confirmClear])
  const checks = validateForm(f)
  // A name typed but not added would be left out of the report without a word; stop and say so.
  const pending = patrollerInput.trim()
  const errors = { ...checks, patrollers: (pending && `Choose Add to include ${pending}, or clear the name.`) || checks.patrollers }
  const invalid = Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]
  const set = (key) => (event) => update({ [key]: event.target.value })

  function submit(event) {
    event.preventDefault()
    if (busy) return
    setTried(true)
    setConfirmClear(false)
    if (invalid) {
      setAttempts((n) => n + 1)
      return
    }
    onSubmit(formToReport(f))
  }

  function field(key, label, input, hint, control = key) {
    const fieldId = `${id}-${control}`
    const message = err(key) ? <em id={fieldId} className="form__error">{errors[key]}</em> : hint && <small id={fieldId} className="form__hint">{hint}</small>
    return (
      <label className={err(key) ? 'is-invalid' : ''}>
        <span id={`${fieldId}-label`}>{label}</span>
        {cloneElement(input, {
          'aria-labelledby': `${fieldId}-label`,
          'aria-invalid': Boolean(err(key)),
          'aria-required': key in errors ? true : undefined,
          'aria-describedby': message ? fieldId : undefined,
        })}
        {message}
      </label>
    )
  }
  const optional = (label) => <>{label} <span className="form__opt">(optional)</span></>
  const sectorError = err('sector')

  return (
    <section className="detail opsx-detail opsx-composer" aria-labelledby={`${id}-title`}>
      <header className="detail__head">
        <div>
          <small>New report</small>
          <h2 id={`${id}-title`}>Log departure</h2>
          <p className="opsx-composer__intro">Fill this in when a team heads out. Closing keeps what you typed.</p>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close. Your draft is kept.">
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <form ref={formRef} id={`${id}-form`} className="form opsx-form" onSubmit={submit} noValidate>
        <datalist id={`${id}-roster`}>
          {roster.map((name) => <option key={name} value={name} />)}
        </datalist>

        <fieldset>
          <legend><span aria-hidden="true">1</span> Departure</legend>
          <div className="opsx-pair">
            {field('date', 'Departure date', <input type="date" value={f.date} onChange={set('date')} />)}
            {field('time', 'Departure time', <input type="time" value={f.time} onChange={set('time')} />)}
          </div>
          <button type="button" className="btn btn--ghost btn--sm opsx-now" onClick={() => update({ date: manilaDayKey(), time: manilaTimeInput() })}>
            Use the time now
          </button>
          <div className={`opsx-sector${sectorError ? ' is-invalid' : ''}`}>
            <span id={`${id}-sector`} className="form__label">Sector</span>
            <div className="opsx-sector__row">
              <div className="opsx-sector__options" role="radiogroup" aria-labelledby={`${id}-sector`} aria-required="true"
                aria-invalid={Boolean(sectorError)} aria-describedby={sectorError ? `${id}-sector-error` : undefined}>
                {sectors.map((s) => (
                  <label key={s}>
                    <input type="radio" name={`${id}-sector`} value={s} checked={f.sector === s} onChange={set('sector')} />
                    <span>{s}</span>
                  </label>
                ))}
              </div>
              <AddSector className="sectorpick__add" label="Add sector" sectors={sectors} onAdd={async (sector) => {
                await onAddSector(sector)
                update({ sector })
              }} />
            </div>
            {sectorError && <em id={`${id}-sector-error`} className="form__error">{sectorError}</em>}
          </div>
          {field('subSector', optional('Sub-sector'), <input className="opsx-sub" value={f.subSector} onChange={set('subSector')} maxLength={2} placeholder="e.g. B" />, 'A letter, as in Sector 3B.')}
          {field('activity', 'Activity', (
            <select value={f.activity} onChange={set('activity')}>
              <option value="">Select…</option>
              {activities.map((a) => <option key={a}>{a}</option>)}
            </select>
          ))}
          {f.activity === 'Other' && field('activity', 'Activity name', <input value={f.otherActivity} onChange={set('otherActivity')} />, null, 'other')}
          {field('location', 'Location / route', <input value={f.location} onChange={set('location')} placeholder="e.g. Brgy. Muzon East to Muzon West" />)}
        </fieldset>

        <fieldset>
          <legend><span aria-hidden="true">2</span> Team</legend>
          {field('commander', 'Sector commander / supervisor', <input value={f.commander} onChange={set('commander')} placeholder="Rank and name" list={`${id}-roster`} />, 'Printed at the top of the report.')}
          {field('teamLeader', 'Team leader', <input value={f.teamLeader} onChange={set('teamLeader')} placeholder="Rank and name" list={`${id}-roster`} />)}
          <div className="opsx-pair">
            {field('dutyGroup', optional('Duty group'), <input value={f.dutyGroup} onChange={set('dutyGroup')} placeholder="e.g. Duty M3 B" />)}
            {field('mobile', optional('Mobile unit'), <input value={f.mobile} onChange={set('mobile')} placeholder="e.g. MPU 111" />)}
          </div>
          <div className={err('patrollers') ? 'is-invalid' : ''}>
            <span className="form__label">Patrollers</span>
            <NameChips label="Add patroller" value={f.patrollers} onChange={(patrollers) => update({ patrollers })}
              input={patrollerInput} onInputChange={onPatrollerInput} suggestions={roster}
              invalid={err('patrollers')} describedBy={`${id}-patrollers`} />
            {err('patrollers')
              ? <em id={`${id}-patrollers`} className="form__error">{errors.patrollers}</em>
              : <small id={`${id}-patrollers`} className="form__hint">Type a name, then press Enter or choose Add.</small>}
          </div>
        </fieldset>

        <fieldset>
          <legend><span aria-hidden="true">3</span> Report wording</legend>
          <label>
            <span id={`${id}-wording`}>{optional('Custom wording')}</span>
            <textarea ref={wording} aria-labelledby={`${id}-wording`} aria-describedby={`${id}-wording-hint`} rows={4}
              value={f.information} onChange={set('information')} placeholder={defaultInformation(formToReport(f))} />
            <small id={`${id}-wording-hint`} className="form__hint">Leave blank to use the standard wording shown in the preview.</small>
          </label>
          {f.information && (
            <button type="button" className="btn btn--ghost btn--sm opsx-now" onClick={() => {
              update({ information: '' })
              wording.current?.focus()
            }}>
              <RotateCcw size={14} aria-hidden="true" /> Use standard wording
            </button>
          )}
          <MessageBox draft title="Group-chat preview" hint="Log the departure to save this report."
            text={loginMessage(formToReport(f), station)} workspace />
        </fieldset>
      </form>

      <footer className="opsx-composer__foot">
        {error && <p className="form__error" role="alert">{error}</p>}
        {tried && invalid && <p className="form__error" role="alert">Fill in the highlighted fields.</p>}
        {confirmClear ? (
          <div className="opsx-confirm" role="group" aria-label="Clear this report?">
            <span>Clear everything typed in this report?</span>
            <button ref={keepButton} type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmClear(false)}>Keep it</button>
            <button type="button" className="btn btn--danger btn--sm" onClick={() => {
              setConfirmClear(false)
              setTried(false)
              onClear()
            }}>Clear form</button>
          </div>
        ) : (
          <div className="opsx-composer__buttons">
            <button ref={clearButton} type="button" className="btn btn--ghost" disabled={busy} onClick={() => setConfirmClear(true)}>Clear form</button>
            <span className="modal__spacer" />
            <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
            <button type="submit" form={`${id}-form`} className="btn btn--primary" disabled={busy}>
              {busy ? 'Logging…' : 'Log departure'}
            </button>
          </div>
        )}
      </footer>
    </section>
  )
}
