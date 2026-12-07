import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react'
import NameChips from '../../../components/NameChips.jsx'
import { activityHeading, fmtTime } from '../utils/reports.js'
import { activityControlId } from '../utils/workspaceFocus.js'

// One label + control + message. `message` is the error, or a hint when there is no error.
function Field({ id, label, error, wide, children }) {
  const messageId = `${id}-message`
  const field = (
    <label className={error ? 'is-invalid' : ''}>
      {label}
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? messageId : undefined })}
      {error && <em id={messageId}>{error}</em>}
    </label>
  )
  return wide ? <div className="form__wide">{field}</div> : field
}

const optional = (label) => <span>{label} <span className="form__opt">(optional)</span></span>

function Summary({ activity: a, attention }) {
  const detail = [
    a.time && fmtTime(a.time),
    a.venue.trim(),
    a.personnel.length && `${a.personnel.length} personnel`,
  ].filter(Boolean).join(' · ')
  return (
    <div className="pcr-activity__summary">
      <strong>{activityHeading(a) || 'Not filled in yet'}</strong>
      {detail && <small>{detail}</small>}
      {attention && <span className="tag tag--danger">Needs attention</span>}
    </div>
  )
}

// One activity of the day's report. `err(field)` is that field's error once Submit was tried.
// A collapsed activity only hides its fields; the values stay in the form.
export default function WorkspaceActivity({
  formId, rowKey, index, count, activity: a, types, roster, collapsed, attention, err, onChange, onRemove, onToggle,
}) {
  const number = index + 1
  const id = (field) => activityControlId(formId, rowKey, field)
  const bodyId = id('body')
  const set = (key) => (e) => onChange({ [key]: e.target.value })
  const typeError = !a.type && err('type')
  const otherError = a.type === 'Other' && err('type')

  return (
    <fieldset className="pcr-activity">
      <legend>
        <span>Activity {number}</span>
        <span className="pcr-activity__actions">
          {count > 1 && (
            <button type="button" id={id('toggle')} className="btn btn--ghost btn--sm" onClick={onToggle}
              aria-expanded={!collapsed} aria-controls={bodyId}
              aria-label={`${collapsed ? 'Expand' : 'Collapse'} activity ${number}`}>
              {collapsed ? <ChevronRight size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
            </button>
          )}
          {count > 1 && (
            <button type="button" className="btn btn--ghost btn--sm btn--ghost-danger" onClick={onRemove}
              aria-label={`Remove activity ${number}`}>
              <Trash2 size={14} aria-hidden="true" /> Remove
            </button>
          )}
        </span>
      </legend>

      {collapsed && <Summary activity={a} attention={attention} />}

      <div id={bodyId} className="form form--grid pcr-activity__body" hidden={collapsed}>
        <Field id={id('type')} label="Type of activity" error={typeError}>
          {(p) => (
            <select {...p} value={a.type} onChange={set('type')}>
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
            {(p) => <input {...p} value={a.otherType} onChange={set('otherType')} />}
          </Field>
        )}
        <Field id={id('topic')} label="Topic / title" error={err('topic')} wide>
          {(p) => <input {...p} value={a.topic} onChange={set('topic')} placeholder="e.g. Anti-bullying and online safety" />}
        </Field>
        <Field id={id('venue')} label="Venue / barangay" error={err('venue')}>
          {(p) => <input {...p} value={a.venue} onChange={set('venue')} placeholder="e.g. Brgy. Kaypian barangay hall" />}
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
