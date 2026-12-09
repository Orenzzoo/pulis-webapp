import { useState } from 'react'
import { X } from 'lucide-react'
import { dateInputToIso, todayInput } from '../../../utils/date.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'

// A department asks the Admin Dept for a document. Admin prepares it and releases it back.
export default function RequestDocumentModal({ department, requester, onCreate, onClose }) {
  useEscapeKey(onClose)
  const [form, setForm] = useState({ title: '', purpose: '', due: todayInput(), urgent: false })
  const [tried, setTried] = useState(false)
  // Saving can fail on the server (connection, file type); keep the form open and say why.
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState('')

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const errors = {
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
        requester,
        due: dateInputToIso(form.due),
        urgent: form.urgent,
      })
    } catch (err) {
      setFailed(err.message)
      setSending(false)
    }
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <form
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-doc-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="request-doc-title">Request a document</h2>
            <p>The Admin Dept prepares it and releases it back to {department}.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label className={err('title') ? 'is-invalid' : ''}>
            Document needed
            <input value={form.title} onChange={set('title')} placeholder="e.g. Certificate of Employment – Pat Juan Reyes" autoFocus />
            {err('title') && <em>{errors.title}</em>}
          </label>
          <label>
            <span>Purpose <span className="form__opt">(optional)</span></span>
            <textarea rows={3} value={form.purpose} onChange={set('purpose')} placeholder="What it's for, or any details Admin should know" />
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
    </div>
  )
}
