// Fill-in inputs for evaluation-style forms (PCOPERF 2A): a rating scorecard, a checklist and
// a live totals strip.
import './FormChoiceFields.css'

// field: { rows: (values) => [[label, value, note?], ...] }. Recomputed on every change, so the
// totals move as soon as a rating or a trait changes.
export function SummaryField({ field, values }) {
  return (
    <dl className="formsummary form__wide" aria-live="polite">
      {field.rows(values).map(([label, value, note]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            {value} {note && <small>{note}</small>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

// field: { label, groups: [{ label, items: [{ key, label, points }] }], scale: ['1'..'5'] }
// value: { [itemKey]: '1'..'5' }. Each row shows points x rating = score as you pick.
export function ScorecardField({ field, value, error, onChange }) {
  const pick = (key, rating) => onChange({ ...value, [key]: value[key] === rating ? '' : rating })

  return (
    <div className={`scorecard form__wide ${error ? 'is-invalid' : ''}`}>
      <span className="scorecard__label">{field.label}</span>
      {field.groups.map((g) => (
        <section key={g.label} className="scorecard__group" aria-label={g.label}>
          <h4>{g.label}</h4>
          {g.items.map((item) => {
            const rating = value[item.key] ?? ''
            return (
              <div key={item.key} className={`scorecard__row ${rating ? '' : 'is-empty'}`}>
                <span className="scorecard__item">{item.label}</span>
                <span className="scorecard__pts">{item.points} {item.points === 1 ? 'pt' : 'pts'}</span>
                <span className="scorecard__op scorecard__op--x" aria-hidden="true">×</span>
                <span className="segmented scorecard__scale" role="radiogroup" aria-label={`Rating for ${item.label}`}>
                  {field.scale.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={rating === s}
                      className={rating === s ? 'is-active' : ''}
                      onClick={() => pick(item.key, s)}
                    >
                      {s}
                    </button>
                  ))}
                </span>
                <span className="scorecard__op scorecard__op--eq" aria-hidden="true">=</span>
                <span className="scorecard__score" aria-label="Weighted score">
                  {rating ? item.points * Number(rating) : '–'}
                </span>
              </div>
            )
          })}
        </section>
      ))}
      {error && <em className="form__error">{error}</em>}
    </div>
  )
}

// field: { label, options, columns? }; value: the ticked options, in option order.
export function ChecksField({ field, value, error, onChange }) {
  const toggle = (o) => onChange(field.options.filter((x) => (x === o ? !value.includes(o) : value.includes(x))))

  return (
    <fieldset className={`checklist form__wide ${error ? 'is-invalid' : ''}`}>
      <legend>{field.label}</legend>
      <div className="checklist__options" style={{ '--cols': field.columns ?? 2 }}>
        {field.options.map((o) => (
          <label key={o} className="form__check">
            <input type="checkbox" checked={value.includes(o)} onChange={() => toggle(o)} />
            {o}
          </label>
        ))}
      </div>
      {error && <em className="form__error">{error}</em>}
    </fieldset>
  )
}
