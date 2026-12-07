import { Trash2 } from 'lucide-react'
import NameChips from '../../../components/NameChips.jsx'

// One activity in the day's report. `err(field)` returns that field's error, if shown.
export default function ActivityCard({ index, activity: a, types, roster, canRemove, err, onChange, onRemove }) {
  const set = (key) => (e) => onChange({ [key]: e.target.value })

  const field = (key, label, input, hint) => (
    <label className={err(key) ? 'is-invalid' : ''}>
      {label}
      {input}
      {err(key) ? <em>{err(key)}</em> : hint && <small>{hint}</small>}
    </label>
  )
  const optional = (label) => <span>{label} <span className="form__opt">(optional)</span></span>

  return (
    <fieldset className="activity">
      <legend>
        <span>Activity {index + 1}</span>
        {canRemove && (
          <button type="button" className="btn btn--ghost btn--sm btn--ghost-danger" onClick={onRemove}>
            <Trash2 size={14} /> Remove
          </button>
        )}
      </legend>

      <div className="form form--grid">
        {field('type', 'Type of activity', (
          <select value={a.type} onChange={set('type')}>
            <option value="">Select…</option>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        ))}
        {a.type === 'Other'
          ? field('type', 'What activity?', <input value={a.otherType} onChange={set('otherType')} />)
          : field('time', optional('Time'), <input type="time" value={a.time} onChange={set('time')} />)}
        {a.type === 'Other' && field('time', optional('Time'), <input type="time" value={a.time} onChange={set('time')} />)}
        <div className="form__wide">
          {field('topic', 'Topic / title', <input value={a.topic} onChange={set('topic')} placeholder="e.g. Anti-bullying and online safety" />)}
        </div>
        {field('venue', 'Venue / barangay', <input value={a.venue} onChange={set('venue')} placeholder="e.g. Brgy. Kaypian barangay hall" />)}
        {field('participants', optional('Participants'), (
          <input value={a.participants} onChange={set('participants')} placeholder="e.g. 120 Grade 9 students" />
        ))}
        <div className="form__wide">
          <span className="form__label">{optional('Personnel involved')}</span>
          <NameChips
            value={a.personnel}
            onChange={(personnel) => onChange({ personnel })}
            input={a.personnelInput}
            onInputChange={(personnelInput) => onChange({ personnelInput })}
            suggestions={roster}
            label={`Add personnel to activity ${index + 1}`}
          />
        </div>
        <div className="form__wide">
          {field('details', optional('Details'), <textarea rows={3} value={a.details} onChange={set('details')} />)}
        </div>
      </div>
    </fieldset>
  )
}
