import { useEffect, useId, useRef, useState } from 'react'
import { Info, Plus } from 'lucide-react'
import ActivityEditor from './ActivityEditor.jsx'
import { blankActivity, errorSummary, formToReport, invalidActivities, longDate, validateReport } from '../utils/reports.js'
import { activityControlId, reportOnDate } from '../utils/pcrView.js'

// The daily report form. Its values are the account's draft (utils/pcrDraft.js), changed through
// `change(draft => nextDraft)`, so they survive a visit to another page. `busy` and `error` come
// from the tab-wide submit lock: a submit still running after the page was left and reopened
// shows here as running, and a failed one keeps the draft and says why.
export default function ReportForm({ draft, change, types, roster, reports, busy, error, dirty, onSubmit, onClear, onEdit }) {
  const formId = useId()
  const formRef = useRef(null)
  const addButton = useRef(null)
  const clearButton = useRef(null)
  const keepButton = useRef(null)
  const focusAdded = useRef(null)
  const focusRemoved = useRef(null)
  const asked = useRef(false)
  const [tried, setTried] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [confirmClear, setConfirmClear] = useState(false)
  const [seenStart, setSeenStart] = useState(draft.start)
  const { form: f, rows } = draft

  // A submitted or cleared draft starts again: no errors, no open question.
  if (seenStart !== draft.start) {
    setSeenStart(draft.start)
    setTried(false)
    setConfirmClear(false)
  }

  const errors = validateReport(f)
  const invalid = Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]
  const attention = tried ? invalidActivities(errors) : []
  const sameDay = reportOnDate(reports, f.date)

  const edit = (fn) => {
    onEdit?.()
    change(fn)
  }
  const update = (patch) => edit((d) => ({ ...d, form: { ...d.form, ...patch } }))
  const updateActivity = (i, patch) => edit((d) => ({
    ...d, form: { ...d.form, activities: d.form.activities.map((a, j) => (j === i ? { ...a, ...patch } : a)) },
  }))

  function addActivity() {
    edit((d) => {
      focusAdded.current = d.nextKey
      return {
        ...d,
        form: { ...d.form, activities: [...d.form.activities, blankActivity()] },
        rows: [...d.rows, { key: d.nextKey, collapsed: false }],
        nextKey: d.nextKey + 1,
      }
    })
  }

  function removeActivity(i) {
    focusRemoved.current = i
    edit((d) => {
      const left = d.rows.filter((_, j) => j !== i)
      // The last activity is always open, so a leftover collapsed flag can't hide it.
      return {
        ...d,
        form: { ...d.form, activities: d.form.activities.filter((_, j) => j !== i) },
        rows: left.length === 1 ? [{ ...left[0], collapsed: false }] : left,
      }
    })
  }

  const toggle = (i) => change((d) => ({ ...d, rows: d.rows.map((r, j) => (j === i ? { ...r, collapsed: !r.collapsed } : r)) }))

  function submit(event) {
    event.preventDefault()
    if (busy) return
    setTried(true)
    setConfirmClear(false)
    if (invalid) {
      // Open every activity with an error, then focus the first bad field once it is on screen.
      const open = invalidActivities(errors)
      change((d) => ({ ...d, rows: d.rows.map((r, j) => (open.includes(j) ? { ...r, collapsed: false } : r)) }))
      setAttempts((n) => n + 1)
      return
    }
    onSubmit(formToReport(f))
  }

  useEffect(() => {
    if (!attempts) return
    const first = formRef.current?.querySelector('[aria-invalid="true"]')
    first?.focus({ preventScroll: true })
    first?.scrollIntoView({ block: 'center' })
  }, [attempts])

  // A new activity opens with its Type select focused. After a removal, focus goes to the
  // activity that took its place, else the one before; a single activity has no toggle, so its
  // Type select; none found, Add.
  useEffect(() => {
    if (focusAdded.current !== null) {
      document.getElementById(activityControlId(formId, focusAdded.current, 'type'))?.focus()
      focusAdded.current = null
    }
    if (focusRemoved.current !== null) {
      const i = focusRemoved.current
      focusRemoved.current = null
      const row = rows.length === 1 ? rows[0] : (rows[i] ?? rows[i - 1])
      const field = rows.length === 1 ? 'type' : 'toggle'
      const target = row && document.getElementById(activityControlId(formId, row.key, field))
      ;(target ?? addButton.current)?.focus()
    }
  }, [rows, formId])

  // The question replaces the buttons, so focus goes to its safe answer, and back to Clear after.
  useEffect(() => {
    if (confirmClear) {
      asked.current = true
      keepButton.current?.focus()
    } else if (asked.current) {
      asked.current = false
      clearButton.current?.focus()
    }
  }, [confirmClear])

  const rosterId = `${formId}-roster`
  const status = (tried && invalid && errorSummary(errors)) || ''

  return (
    <form ref={formRef} className="pcrx-form" onSubmit={submit} noValidate aria-label="Daily report">
      <fieldset className="pcrx-form__fields" disabled={busy}>
        <legend className="pcrx-visually-hidden">Daily report</legend>
        <section className="card pcrx-card" aria-labelledby={`${formId}-details`}>
          <h2 id={`${formId}-details`} className="pcrx-card__title">Report details</h2>
          <div className="form pcrx-details">
            <label className={err('date') ? 'is-invalid' : undefined}>
              <span>Report date</span>
              <input type="date" value={f.date} onChange={(e) => update({ date: e.target.value })} aria-required="true"
                aria-invalid={Boolean(err('date'))} aria-describedby={err('date') ? `${formId}-date-message` : sameDay ? `${formId}-date-note` : undefined} />
              {err('date') && <em id={`${formId}-date-message`} className="form__error">{errors.date}</em>}
            </label>
            <label className={err('preparedBy') ? 'is-invalid' : undefined}>
              <span>Prepared by</span>
              <input value={f.preparedBy} list={rosterId} onChange={(e) => update({ preparedBy: e.target.value })} aria-required="true"
                aria-invalid={Boolean(err('preparedBy'))} aria-describedby={err('preparedBy') ? `${formId}-prepared-message` : undefined} />
              {err('preparedBy') && <em id={`${formId}-prepared-message`} className="form__error">{errors.preparedBy}</em>}
            </label>
            <label>
              <span>Noted by <span className="form__opt">(optional)</span></span>
              <input value={f.notedBy} list={rosterId} placeholder="e.g. PCR chief" onChange={(e) => update({ notedBy: e.target.value })} />
            </label>
            <datalist id={rosterId}>
              {roster.map((name) => <option key={name} value={name} />)}
            </datalist>
          </div>
          {sameDay && (
            <p id={`${formId}-date-note`} className="pcrx-note">
              <Info size={15} aria-hidden="true" />
              <span>{sameDay.id} already covers {longDate(f.date)}. You can still submit another report for this date.</span>
            </p>
          )}
        </section>

        <section className="pcrx-acts" aria-labelledby={`${formId}-acts`}>
          <h2 id={`${formId}-acts`} className="pcrx-section-title">
            What we did <span className="pcrx-count">{f.activities.length}</span>
          </h2>
          {f.activities.map((a, i) => {
            const row = rows[i] ?? { key: `extra-${i}`, collapsed: false }
            return (
              <ActivityEditor key={row.key} formId={formId} rowKey={row.key} index={i} count={f.activities.length}
                activity={a} types={types} roster={roster} collapsed={f.activities.length > 1 && row.collapsed}
                attention={attention.includes(i)} err={(key) => err(`activities.${i}.${key}`)}
                onChange={(patch) => updateActivity(i, patch)} onRemove={() => removeActivity(i)} onToggle={() => toggle(i)} />
            )
          })}
          <button type="button" ref={addButton} className="pcrx-add" onClick={addActivity}>
            <Plus size={16} aria-hidden="true" /> Add another activity
          </button>
        </section>
      </fieldset>

      <footer className="pcrx-bar">
        {confirmClear ? (
          <div className="pcrx-bar__confirm" role="group" aria-label="Clear this report?">
            <span>Clear everything typed in this report? This can’t be undone.</span>
            <button ref={keepButton} type="button" className="btn btn--ghost" onClick={() => setConfirmClear(false)}>Keep it</button>
            <button type="button" className="btn btn--danger" onClick={() => {
              setConfirmClear(false)
              onClear()
            }}>Clear report</button>
          </div>
        ) : (
          <>
            <div className="pcrx-bar__status">
              {error && <p className="form__error" role="alert">{error} Your draft is kept; try again.</p>}
              {status && <p className="form__error" role="alert">{status}</p>}
              {!error && !status && (
                <small>{busy ? 'Submitting the report…' : dirty ? 'Draft kept while you visit other pages.' : 'Add what the team did today, then submit.'}</small>
              )}
            </div>
            <div className="pcrx-bar__buttons">
              <button ref={clearButton} type="button" className="btn btn--ghost" disabled={busy}
                onClick={() => (dirty ? setConfirmClear(true) : onClear())}>Clear</button>
              <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</button>
            </div>
          </>
        )}
      </footer>
    </form>
  )
}
