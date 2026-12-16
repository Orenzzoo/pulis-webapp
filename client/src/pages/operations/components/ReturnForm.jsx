import { useEffect, useId, useRef, useState } from 'react'
import { manilaDayKey, manilaInputToIso, manilaTimeInput } from '../utils/manilaTime.js'

// "Record team return" inside the inspector. Opens on the station's current date and time.
// The page's lock (`busy`) decides whether it can save; a failure keeps everything typed.
export default function ReturnForm({ startAt, busy, error, onSubmit, onCancel, onEdit }) {
  const [date, setDate] = useState(() => manilaDayKey())
  const [time, setTime] = useState(() => manilaTimeInput())
  const [remarks, setRemarks] = useState('')
  const [problem, setProblem] = useState('')
  const titleId = useId()
  const errorId = useId()
  const dateInput = useRef(null)
  const timeInput = useRef(null)
  const message = problem || error

  // The button that opened the form is gone; start on the first field.
  useEffect(() => {
    dateInput.current?.focus()
  }, [])

  const edit = (setter) => (event) => {
    setter(event.target.value)
    setProblem('')
    onEdit()
  }

  function submit(event) {
    event.preventDefault()
    if (busy) return
    if (!date || !time) {
      setProblem('Enter the time the team got back.')
      ;(date ? timeInput : dateInput).current?.focus()
      return
    }
    const endAt = manilaInputToIso(date, time)
    if (new Date(endAt) <= new Date(startAt)) {
      setProblem('Return time must be after departure.')
      timeInput.current?.focus()
      return
    }
    onSubmit(endAt, remarks.trim())
  }

  return (
    <form className="release opsx-return" onSubmit={submit} noValidate aria-labelledby={titleId}>
      <h3 id={titleId}>Record team return</h3>
      <div className="form__row">
        <label>
          Return date
          <input ref={dateInput} type="date" value={date} onChange={edit(setDate)} aria-required="true"
            aria-invalid={Boolean(problem && !date)} aria-describedby={message ? errorId : undefined} />
        </label>
        <label>
          Return time
          <input ref={timeInput} type="time" value={time} onChange={edit(setTime)} aria-required="true"
            aria-invalid={Boolean(problem && date)} aria-describedby={message ? errorId : undefined} />
        </label>
      </div>
      <label>
        <span>Remarks <span className="form__opt">(optional)</span></span>
        <textarea rows={3} value={remarks} onChange={edit(setRemarks)} placeholder="e.g. No untoward incident." />
      </label>
      {message && <p id={errorId} className="form__error" role="alert">{message}</p>}
      <div className="detail__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={busy} aria-disabled={busy || undefined}>
          {busy ? 'Saving return…' : 'Confirm return'}
        </button>
      </div>
    </form>
  )
}
