import { useState } from 'react'
import { Plus } from 'lucide-react'
import ActivityCard from './ActivityCard.jsx'
import { blankActivity, blankReport, formToReport, validateReport } from '../utils/reports.js'

// Controlled by the page (`onChange` is its setState), which also shows the live preview.
export default function DailyReportForm({ value: f, onChange, types, roster, onSubmit }) {
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const errors = validateReport(f)
  const err = (key) => tried && errors[key]

  // Functional updates so quick successive edits never overwrite each other.
  const update = (patch) => {
    setSubmitError('')
    onChange((cur) => ({ ...cur, ...patch }))
  }
  const updateActivity = (i, patch) => {
    setSubmitError('')
    onChange((cur) => ({ ...cur, activities: cur.activities.map((a, j) => (j === i ? { ...a, ...patch } : a)) }))
  }
  const removeActivity = (i) => {
    setSubmitError('')
    onChange((cur) => ({ ...cur, activities: cur.activities.filter((_, j) => j !== i) }))
  }

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    setSubmitError('')
    if (Object.values(errors).some(Boolean)) {
      // Jump to the first problem once the error styles have rendered.
      const formEl = e.currentTarget
      requestAnimationFrame(() => formEl.querySelector('.is-invalid input, .is-invalid select')?.focus())
      return
    }
    setSaving(true)
    try {
      await onSubmit(formToReport(f))
      setTried(false)
    } catch (err) {
      setSubmitError(err?.message || 'Could not submit report.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="card opsform" onSubmit={submit} noValidate>
      <section>
        <h2 className="opsform__title"><span>1</span> Report date</h2>
        <div className="form form--grid">
          <label className={err('date') ? 'is-invalid' : ''}>
            Date
            <input type="date" value={f.date} onChange={(e) => update({ date: e.target.value })} />
            {err('date') && <em>{errors.date}</em>}
          </label>
        </div>
      </section>

      <section>
        <h2 className="opsform__title"><span>2</span> What we did today</h2>
        <div className="activities">
          {f.activities.map((a, i) => (
            <ActivityCard
              key={i}
              index={i}
              activity={a}
              types={types}
              roster={roster}
              canRemove={f.activities.length > 1}
              err={(key) => err(`activities.${i}.${key}`)}
              onChange={(patch) => updateActivity(i, patch)}
              onRemove={() => removeActivity(i)}
            />
          ))}
          <button
            type="button"
            className="addsector activities__add"
            onClick={() => update({ activities: [...f.activities, blankActivity()] })}
          >
            <Plus size={16} /> Add another activity
          </button>
        </div>
      </section>

      <section>
        <h2 className="opsform__title"><span>3</span> Sign-off</h2>
        <div className="form form--grid">
          <label className={err('preparedBy') ? 'is-invalid' : ''}>
            Prepared by
            <input value={f.preparedBy} onChange={(e) => update({ preparedBy: e.target.value })} list="pcr-roster" />
            {err('preparedBy') && <em>{errors.preparedBy}</em>}
          </label>
          <label>
            <span>Noted by <span className="form__opt">(optional)</span></span>
            <input value={f.notedBy} onChange={(e) => update({ notedBy: e.target.value })} placeholder="e.g. PCR chief" list="pcr-roster" />
          </label>
          <datalist id="pcr-roster">
            {roster.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      </section>

      <footer className="opsform__foot">
        {submitError ? (
          <p className="form__error" role="alert">{submitError}</p>
        ) : (
          tried && Object.values(errors).some(Boolean) && <p className="form__error">Fill in the highlighted fields.</p>
        )}
        <span className="modal__spacer" />
        <button
          type="button"
          className="btn btn--ghost"
          disabled={saving}
          onClick={() => {
            setTried(false)
            setSubmitError('')
            onChange(blankReport(f.preparedBy, f.notedBy))
          }}
        >
          Clear
        </button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Submitting…' : 'Submit report'}
        </button>
      </footer>
    </form>
  )
}
