import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import { dateInputToIso, todayInput } from '../../../utils/date.js'

function OriginalRequestDialog({ onClose, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className="modal request-dialog" aria-labelledby="new-request-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}>
      {children}
    </dialog>
  )
}

export default function NewRequestModal({ departments, onCreate, onClose, workspace = false }) {
  const [form, setForm] = useState({
    title: '',
    department: '',
    requester: '',
    due: todayInput(),
    urgent: false,
  })
  const [tried, setTried] = useState(false)

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const missing = {
    title: !form.title.trim(),
    department: !form.department,
    requester: !form.requester.trim(),
    due: !form.due,
  }
  const valid = !Object.values(missing).some(Boolean)

  function submit(e) {
    e.preventDefault()
    setTried(true)
    if (!valid) {
      const first = Object.keys(missing).find((key) => missing[key])
      e.currentTarget.elements.namedItem(first)?.focus()
      return
    }
    onCreate({
      title: form.title.trim(),
      department: form.department,
      requester: form.requester.trim(),
      due: dateInputToIso(form.due),
      urgent: form.urgent,
    })
  }

  const err = (key) => (tried && missing[key] ? 'is-invalid' : '')

  const formCard = (
      <form
        className={workspace ? 'modal__card new-request-sheet' : 'modal__card'}
        onSubmit={submit}
        noValidate
      >
        <header className="modal__head" style={{ '--shift': 'var(--blue)' }}>
          <div>
            <h2 id="new-request-title">New document request</h2>
            <p>For requests that came in by paper, phone or walk-in</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label className={err('title')}>
            Document requested
            <input name="title" value={form.title} onChange={set('title')} aria-invalid={Boolean(err('title'))} placeholder="e.g. Service record" autoFocus required />
          </label>
          <label className={err('department')}>
            Requesting department
            <select name="department" value={form.department} onChange={set('department')} aria-invalid={Boolean(err('department'))} required>
              <option value="">Select department…</option>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className={err('requester')}>
            Requested by
            <input name="requester" value={form.requester} onChange={set('requester')} aria-invalid={Boolean(err('requester'))} placeholder="Rank and name" required />
          </label>
          <div className="form__row">
            <label className={err('due')}>
              Due date
              <input name="due" type="date" value={form.due} onChange={set('due')} aria-invalid={Boolean(err('due'))} required />
            </label>
            <label className="form__check">
              <input type="checkbox" checked={form.urgent} onChange={set('urgent')} />
              Urgent
            </label>
          </div>
          {tried && !valid && <p className="form__error" role="alert">Fill in the highlighted fields.</p>}
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary">Create request</button>
        </footer>
      </form>
  )

  return workspace ? (
    <WorkspaceDialog labelledBy="new-request-title" onClose={onClose}>{formCard}</WorkspaceDialog>
  ) : (
    <OriginalRequestDialog onClose={onClose}>{formCard}</OriginalRequestDialog>
  )
}
