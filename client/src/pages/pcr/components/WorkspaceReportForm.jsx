import { useEffect, useId, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import WorkspaceActivity from './WorkspaceActivity.jsx'
import {
  blankActivity, blankReport, errorSummary, formToReport, invalidActivities, validateReport,
} from '../utils/reports.js'
import { activityControlId } from '../utils/workspaceFocus.js'
import '../../operations/Interventions.css'
import '../../operations/WorkspaceOperations.css'
import '../WorkspacePcr.css'

// Each activity has a stable key (so removing one doesn't shift another's typed-but-unadded name)
// and a collapsed flag. `rows` always lines up with form.activities.
const freshRows = (count = 1, from = 0) => Array.from({ length: count }, (_, i) => ({ key: from + i, collapsed: false }))

// Controlled by the page (`onChange` is its setState); the page also owns the draft preview and
// the "started with" values, so `onReset` hands it the blank report to restart from.
export default function WorkspaceReportForm({ value: f, onChange, types, roster, onSubmit, onReset }) {
  const formId = useId()
  const form = useRef(null)
  const nextKey = useRef(1)
  const focusAdded = useRef(null)
  const focusRemoved = useRef(null) // index of the activity just removed
  const addButton = useRef(null)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [rows, setRows] = useState(() => freshRows())
  const [focusRequest, setFocusRequest] = useState(0)
  const errors = validateReport(f)
  const invalid = Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]
  const attention = tried ? invalidActivities(errors) : []

  // Functional updates so quick successive edits never overwrite each other.
  const update = (patch) => onChange((cur) => ({ ...cur, ...patch }))
  const updateActivity = (i, patch) =>
    onChange((cur) => ({ ...cur, activities: cur.activities.map((a, j) => (j === i ? { ...a, ...patch } : a)) }))

  function addActivity() {
    const key = nextKey.current++
    focusAdded.current = key
    onChange((cur) => ({ ...cur, activities: [...cur.activities, blankActivity()] }))
    setRows((cur) => [...cur, { key, collapsed: false }])
  }

  function removeActivity(i) {
    focusRemoved.current = i
    onChange((cur) => ({ ...cur, activities: cur.activities.filter((_, j) => j !== i) }))
    // The last activity is always open, so a leftover collapsed flag can't hide it.
    setRows((cur) => {
      const next = cur.filter((_, j) => j !== i)
      return next.length === 1 ? [{ ...next[0], collapsed: false }] : next
    })
  }

  const toggle = (i) => setRows((cur) => cur.map((r, j) => (j === i ? { ...r, collapsed: !r.collapsed } : r)))

  function restart(report) {
    setTried(false)
    setSubmitError('')
    setRows(freshRows(1, nextKey.current++))
    onReset(report)
  }

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setSubmitError('')
    setTried(true)
    if (invalid) {
      const open = invalidActivities(errors)
      setRows((cur) => cur.map((r, j) => (open.includes(j) ? { ...r, collapsed: false } : r)))
      setFocusRequest((n) => n + 1)
      return
    }
    setSaving(true)
    try {
      await onSubmit(formToReport(f))
      restart(blankReport(f.preparedBy.trim(), f.notedBy.trim()))
    } catch (error) {
      setSubmitError(error?.message || 'Could not submit PCR report.')
    } finally {
      setSaving(false)
    }
  }

  // After the render that shows the errors (and opens collapsed activities), go to the first one.
  useEffect(() => {
    if (!focusRequest) return
    const first = form.current?.querySelector('[aria-invalid="true"]')
    first?.focus({ preventScroll: true })
    first?.scrollIntoView({ block: 'center' })
  }, [focusRequest])

  // A new activity opens with its Type select focused.
  useEffect(() => {
    if (focusAdded.current !== null) {
      document.getElementById(activityControlId(formId, focusAdded.current, 'type'))?.focus()
      focusAdded.current = null
    }
    // The Remove button is gone: go to the toggle of the activity that took its place, else the
    // one before it. A single activity has no toggle, so its Type select; none left, Add.
    if (focusRemoved.current !== null) {
      const i = focusRemoved.current
      focusRemoved.current = null
      const row = rows.length === 1 ? rows[0] : (rows[i] ?? rows[i - 1])
      const field = rows.length === 1 ? 'type' : 'toggle'
      const target = row && document.getElementById(activityControlId(formId, row.key, field))
      const next = target ?? addButton.current
      next?.focus()
    }
  }, [rows, formId])

  const rosterId = `${formId}-roster`

  return (
    <form ref={form} className="opsform pcr-form" onSubmit={submit} noValidate>
      <section>
        <h2 className="opsform__title">Report date</h2>
        <div className="form form--grid">
          <label className={err('date') ? 'is-invalid' : ''}>
            Date
            <input type="date" value={f.date} onChange={(e) => update({ date: e.target.value })}
              aria-invalid={Boolean(err('date'))} aria-describedby={err('date') ? `${formId}-date-message` : undefined} />
            {err('date') && <em id={`${formId}-date-message`}>{errors.date}</em>}
          </label>
        </div>
      </section>

      <section>
        <h2 className="opsform__title">What we did today</h2>
        <div className="pcr-activities">
          {f.activities.map((a, i) => {
            const row = rows[i] ?? { key: `extra-${i}`, collapsed: false }
            return (
              <WorkspaceActivity
                key={row.key}
                formId={formId}
                rowKey={row.key}
                index={i}
                count={f.activities.length}
                activity={a}
                types={types}
                roster={roster}
                collapsed={f.activities.length > 1 && row.collapsed}
                attention={attention.includes(i)}
                err={(key) => err(`activities.${i}.${key}`)}
                onChange={(patch) => updateActivity(i, patch)}
                onRemove={() => removeActivity(i)}
                onToggle={() => toggle(i)}
              />
            )
          })}
          <button type="button" ref={addButton} className="addsector" onClick={addActivity}>
            <Plus size={16} aria-hidden="true" /> Add another activity
          </button>
        </div>
      </section>

      <section>
        <h2 className="opsform__title">Sign-off</h2>
        <div className="form form--grid">
          <label className={err('preparedBy') ? 'is-invalid' : ''}>
            Prepared by
            <input value={f.preparedBy} list={rosterId} onChange={(e) => update({ preparedBy: e.target.value })}
              aria-invalid={Boolean(err('preparedBy'))} aria-describedby={err('preparedBy') ? `${formId}-prepared-message` : undefined} />
            {err('preparedBy') && <em id={`${formId}-prepared-message`}>{errors.preparedBy}</em>}
          </label>
          <label>
            <span>Noted by <span className="form__opt">(optional)</span></span>
            <input value={f.notedBy} list={rosterId} placeholder="e.g. PCR chief" onChange={(e) => update({ notedBy: e.target.value })} />
          </label>
          <datalist id={rosterId}>
            {roster.map((name) => <option key={name} value={name} />)}
          </datalist>
        </div>
      </section>

      <footer className="opsform__foot">
        {submitError && <p className="form__error" role="alert">{submitError}</p>}
        {tried && invalid && <p className="form__error" role="alert">{errorSummary(errors)}</p>}
        <span className="modal__spacer" />
        <button type="button" className="btn btn--ghost" disabled={saving} onClick={() => restart(blankReport(f.preparedBy, f.notedBy))}>Clear</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Submitting…' : 'Submit report'}</button>
      </footer>
    </form>
  )
}
