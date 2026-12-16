import { useState } from 'react'
import { X } from 'lucide-react'
import { dateInputToIso, todayInput } from '../../../utils/date.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'

export default function NewRequestModal({ departments, onCreate, onClose }) {
  const [form, setForm] = useState({
    title: '',
    department: '',
    requester: '',
    due: todayInput(),
    urgent: false,
  })
  const [tried, setTried] = useState(false)
  // Saving can fail on the server (connection, file type); keep the form open and say why.
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState('')
  useEscapeKey(sending ? null : onClose)
  const dialogRef = useModalFocus()

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const missing = {
    title: !form.title.trim(),
    department: !form.department,
    requester: !form.requester.trim(),
    due: !form.due,
  }
  const valid = !Object.values(missing).some(Boolean)

  async function submit(e) {
    e.preventDefault()
    if (sending) return
    setTried(true)
    if (!valid) return
    setSending(true)
    setFailed('')
    try {
      await onCreate({
        title: form.title.trim(),
        department: form.department,
        requester: form.requester.trim(),
        due: dateInputToIso(form.due),
        urgent: form.urgent,
      })
    } catch (err) {
      setFailed(err?.message || "Couldn't log the request. Try again.")
      setSending(false)
    }
  }

  const err = (key) => (tried && missing[key] ? 'is-invalid' : '')

  return (
    <div className="modal" onMouseDown={() => !sending && onClose()}>
      <form
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-request-title"
      >
        <header className="modal__head" style={{ '--shift': 'var(--blue)' }}>
          <div>
            <h2 id="new-request-title">Log a walk-in request</h2>
            <p>Someone asked the Admin Dept on paper, by phone or in person. Log it here so it's tracked.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={sending} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label className={err('title')}>
            Document requested
            <input value={form.title} onChange={set('title')} placeholder="e.g. Service Record – PSSg Reyes" autoFocus />
          </label>
          <label className={err('department')}>
            Requesting department
            <select value={form.department} onChange={set('department')}>
              <option value="">Select department…</option>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className={err('requester')}>
            Requested by
            <input value={form.requester} onChange={set('requester')} placeholder="Rank and name" />
          </label>
          <div className="form__row">
            <label className={err('due')}>
              Due date
              <input type="date" value={form.due} onChange={set('due')} />
            </label>
            <label className="form__check">
              <input type="checkbox" checked={form.urgent} onChange={set('urgent')} />
              Urgent
            </label>
          </div>
          {tried && !valid && <p className="form__error">Fill in the highlighted fields.</p>}
        </div>

        {failed && <p className="form__error modal__failed" role="alert">{failed}</p>}
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={sending}>{sending ? 'Saving…' : 'Log walk-in request'}</button>
        </footer>
      </form>
    </div>
  )
}
