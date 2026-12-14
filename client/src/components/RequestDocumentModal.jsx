import WorkspaceDialog from './WorkspaceDialog.jsx'
import { useState } from 'react'
import { X } from 'lucide-react'
import { dateInputToIso, todayInput } from '../utils/date.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'

// A department asks another department for a document. That department prepares it and
// releases it back. `choices`: the departments that can be asked (not this one, not the Chief).
export default function RequestDocumentModal({ department, requester, choices, onCreate, onClose, workspace = false }) {
  // The workspace dialog handles Escape itself (its cancel event).
  useEscapeKey(onClose, !workspace)
  const [form, setForm] = useState({
    to: choices.includes('Admin Dept') ? 'Admin Dept' : '',
    title: '',
    purpose: '',
    due: todayInput(),
    urgent: false,
  })
  const [tried, setTried] = useState(false)
  // Saving can fail on the server (connection, file type); keep the form open and say why.
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState('')

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const errors = {
    to: !form.to && 'Pick the department to ask',
    title: !form.title.trim() && 'Say which document you need',
    due: (!form.due && 'Required') || (form.due < todayInput() && "Can't be in the past"),
  }
  const valid = !Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]

  async function submit(e) {
    e.preventDefault()
    setTried(true)
    if (!valid) return
    setSending(true)
    setFailed('')
    try {
      await onCreate({
        title: form.title.trim(),
        purpose: form.purpose.trim(),
        department,
        to: form.to,
        requester,
        due: dateInputToIso(form.due),
        urgent: form.urgent,
      })
    } catch (err) {
      setFailed(err.message)
      setSending(false)
    }
  }

  const card = (
      <form
        className={workspace ? 'modal__card new-request-sheet' : 'modal__card'}
        onMouseDown={workspace ? undefined : (e) => e.stopPropagation()}
        onSubmit={submit}
        noValidate
        role={workspace ? undefined : "dialog"}
        aria-modal={workspace ? undefined : "true"}
        aria-labelledby={workspace ? undefined : "request-doc-title"}
      >
        <header className="modal__head">
          <div>
            <h2 id="request-doc-title">Request a document</h2>
            <p>The department you ask prepares it and releases it back to {department}.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label className={err('to') ? 'is-invalid' : ''}>
            Ask
            <select value={form.to} onChange={set('to')}>
              <option value="">Select a department…</option>
              {choices.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            {err('to') && <em>{errors.to}</em>}
          </label>
          <label className={err('title') ? 'is-invalid' : ''}>
            Document needed
            <input value={form.title} onChange={set('title')} placeholder={workspace ? 'e.g. Certificate of Employment' : 'e.g. Certificate of Employment – Pat Juan Reyes'} autoFocus />
            {err('title') && <em>{errors.title}</em>}
          </label>
          <label>
            <span>Purpose <span className="form__opt">(optional)</span></span>
            <textarea rows={3} value={form.purpose} onChange={set('purpose')} placeholder="What it's for, or any details they should know" />
          </label>
          <div className="form__row">
            <label className={err('due') ? 'is-invalid' : ''}>
              Needed by
              <input type="date" value={form.due} min={todayInput()} onChange={set('due')} />
              {err('due') && <em>{errors.due}</em>}
            </label>
            <label className="form__check">
              <input type="checkbox" checked={form.urgent} onChange={set('urgent')} />
              Urgent
            </label>
          </div>
          <p className="form__note">Requested by {requester}, {department}.</p>
        </div>

        {failed && <p className="form__error modal__failed" role="alert">{failed}</p>}
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={sending}>{sending ? 'Sending…' : 'Send request'}</button>
        </footer>
      </form>
  )
  return workspace ? (
    <WorkspaceDialog labelledBy="request-doc-title" onClose={onClose}>{card}</WorkspaceDialog>
  ) : (
    <div className="modal" onMouseDown={onClose}>
      {card}
    </div>
  )
}
