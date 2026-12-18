import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import NameChips from '../../../components/NameChips.jsx'
import { activityHeading, fmtTime } from '../utils/reports.js'
import { activityControlId } from '../utils/pcrView.js'

// One label + control + message. `children` gets the id and aria wiring for its control.
function Field({ id, label, error, wide, children }) {
  const messageId = `${id}-message`
  return (
    <label className={`${error ? 'is-invalid' : ''}${wide ? ' form__wide' : ''}`.trim() || undefined}>
      <span>{label}</span>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? messageId : undefined })}
      {error && <em id={messageId} className="form__error">{error}</em>}
    </label>
  )
}

const optional = (label) => <>{label} <span className="form__opt">(optional)</span></>

function Summary({ activity: a }) {
  const detail = [a.time && fmtTime(a.time), a.venue.trim(), a.personnel.length && `${a.personnel.length} personnel`]
    .filter(Boolean).join(' · ')
  return (
    <span className="pcrx-act__summary">
      <strong>{activityHeading(a) || 'Not filled in yet'}</strong>
      {detail && <small>{detail}</small>}
    </span>
  )
}

// One activity of the day's report: a numbered card that collapses to a summary line. Every field
// is on every screen size; collapsing only hides them, the values stay in the draft.
// `err(field)` is that field's error once Submit was tried.
export default function ActivityEditor({
  formId, rowKey, index, count, activity: a, types, roster, collapsed, attention, err, onChange, onRemove, onToggle,
}) {
  const number = index + 1
  const id = (field) => activityControlId(formId, rowKey, field)
  const bodyId = id('body')
  const set = (key) => (e) => onChange({ [key]: e.target.value })
  const typeError = !a.type && err('type')
  const otherError = a.type === 'Other' && err('type')
  const canCollapse = count > 1

  return (
    <fieldset className={`pcrx-act${attention ? ' is-invalid' : ''}${collapsed ? ' is-collapsed' : ''}`}>
      <legend className="pcrx-visually-hidden">Activity {number}</legend>
      <div className="pcrx-act__head">
        <span className="pcrx-act__num" aria-hidden="true">{number}</span>
        {collapsed ? <Summary activity={a} /> : (
          <span className="pcrx-act__title">{activityHeading(a) || `Activity ${number}`}</span>
        )}
        {attention && <span className="tag tag--danger">Needs attention</span>}
        <span className="pcrx-act__tools">
          {canCollapse && (
            <button type="button" id={id('toggle')} className="btn btn--ghost btn--sm" onClick={onToggle}
              aria-expanded={!collapsed} aria-controls={bodyId}
              aria-label={`${collapsed ? 'Edit' : 'Collapse'} activity ${number}`}>
              {collapsed ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
              <span>{collapsed ? 'Edit' : 'Collapse'}</span>
            </button>
          )}
          {canCollapse && (
            <button type="button" className="btn btn--ghost btn--sm pcrx-act__remove" onClick={onRemove}
              aria-label={`Remove activity ${number}`}>
              <Trash2 size={14} aria-hidden="true" /> <span>Remove</span>
            </button>
          )}
        </span>
      </div>

      <div id={bodyId} className="form form--grid pcrx-act__body" hidden={collapsed}>
        <Field id={id('type')} label="Type of activity" error={typeError}>
          {(p) => (
            <select {...p} value={a.type} onChange={set('type')} aria-required="true">
              <option value="">Select…</option>
              {types.map((t) => <option key={t}>{t}</option>)}
            </select>
          )}
        </Field>
        <Field id={id('time')} label={optional('Time')}>
          {(p) => <input {...p} type="time" value={a.time} onChange={set('time')} />}
        </Field>
        {a.type === 'Other' && (
          <Field id={id('other')} label="What activity?" error={otherError} wide>
            {(p) => <input {...p} value={a.otherType} onChange={set('otherType')} aria-required="true" />}
          </Field>
        )}
        <Field id={id('topic')} label="Topic / title" error={err('topic')} wide>
          {(p) => <input {...p} value={a.topic} onChange={set('topic')} aria-required="true"
            placeholder="e.g. Anti-bullying and online safety" />}
        </Field>
        <Field id={id('venue')} label="Venue / barangay" error={err('venue')}>
          {(p) => <input {...p} value={a.venue} onChange={set('venue')} aria-required="true" placeholder="e.g. Brgy. Kaypian hall" />}
        </Field>
        <Field id={id('participants')} label={optional('Participants')}>
          {(p) => <input {...p} value={a.participants} onChange={set('participants')} placeholder="e.g. 120 Grade 9 students" />}
        </Field>
        <div className="form__wide">
          <span className="form__label">{optional('Personnel involved')}</span>
          <NameChips value={a.personnel} onChange={(personnel) => onChange({ personnel })}
            input={a.personnelInput} onInputChange={(personnelInput) => onChange({ personnelInput })} suggestions={roster}
            label={`Add personnel to activity ${number}`} />
        </div>
        <Field id={id('details')} label={optional('Details')} wide>
          {(p) => <textarea {...p} rows={3} value={a.details} onChange={set('details')} />}
        </Field>
      </div>
    </fieldset>
  )
}
