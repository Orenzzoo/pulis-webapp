import { useRef, useState } from 'react'
import { FilePen, FileUp, X } from 'lucide-react'
import FormFillModal from '../../admin/components/FormFillModal.jsx'
import { useAdminStore } from '../../admin/store/useAdminStore.js'
import { fmtSize, UPLOAD_ACCEPT, UPLOAD_MAX_BYTES } from '../../../utils/documents.js'
import { ISSUE_TYPES } from '../../../utils/issuances.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import '../../../styles/issuances.css'

const ALLOWED_EXTS = UPLOAD_ACCEPT.split(',')

// The Chief issues a memo or an order to departments. The file is either a signed copy the Chief
// uploads or one made from the station's Memorandum form; it goes out released, and each
// department it's issued to is asked to acknowledge it.
export default function IssueDocumentModal({ departments, docTypes, onIssue, onClose }) {
  const { formTemplates } = useAdminStore()
  const types = docTypes.filter((t) => ISSUE_TYPES.includes(t.id))
  const templates = formTemplates.filter((t) => ISSUE_TYPES.includes(t.docType))
  const [form, setForm] = useState({ title: '', type: types[0]?.id ?? '', refNo: '', notes: '' })
  const [file, setFile] = useState(null)
  const [to, setTo] = useState(departments)
  const [filling, setFilling] = useState(null) // a form template while the Chief fills it in
  const [tried, setTried] = useState(false)
  const [sending, setSending] = useState(false)
  // Blocks a second submit before the button re-renders as disabled (a double click or Enter).
  const inFlight = useRef(false)
  const [failed, setFailed] = useState('')
  useEscapeKey(!filling && !sending ? onClose : null)
  const dialogRef = useModalFocus(!filling)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const all = to.length === departments.length
  const toggle = (dept) => setTo((cur) => (cur.includes(dept) ? cur.filter((d) => d !== dept) : [...cur, dept]))

  function pickFile(e) {
    const picked = e.target.files[0] ?? null
    setFile(picked)
    if (picked && !form.title.trim()) setForm((f) => ({ ...f, title: picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }))
  }

  // The filled form comes back as a PDF with a title; it becomes the file to issue.
  function takeFilledForm(fields, pdf) {
    setFile(pdf)
    setForm((f) => ({ ...f, title: fields.title, refNo: fields.refNo || f.refNo, type: ISSUE_TYPES.includes(fields.type) ? fields.type : f.type }))
    setFilling(null)
  }

  const fileBadType = file && !ALLOWED_EXTS.some((ext) => file.name.toLowerCase().endsWith(ext))
  const errors = {
    file:
      (!file && 'Upload the signed file or fill out the form') ||
      (fileBadType && 'File must be a PDF, JPG, PNG or Word file') ||
      (file.size === 0 && 'The selected file is empty') ||
      (file.size > UPLOAD_MAX_BYTES && 'File is larger than 25 MB'),
    title: !form.title.trim() && 'Required',
    to: to.length === 0 && 'Pick at least one department',
  }
  const err = (key) => tried && errors[key]

  async function submit(e) {
    e.preventDefault()
    if (sending) return
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    if (inFlight.current) return
    inFlight.current = true
    setSending(true)
    setFailed('')
    try {
      // Keep the station's department order, not the order they were ticked.
      await onIssue({ ...form, title: form.title.trim(), refNo: form.refNo.trim(), notes: form.notes.trim() }, file, departments.filter((d) => to.includes(d)))
    } catch (error) {
      setFailed(error?.message || "Couldn't issue the document. Try again.")
      setSending(false)
      inFlight.current = false
    }
  }

  if (filling) return <FormFillModal template={filling} saveLabel="Use this memo" onSave={takeFilledForm} onClose={() => setFilling(null)} />

  return (
    <div className="modal" onMouseDown={() => !sending && onClose()}>
      <form ref={dialogRef} className="modal__card" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="issue-title">
        <header className="modal__head">
          <div>
            <h2 id="issue-title">Issue a memo or order</h2>
            <p>It goes out released to the departments you pick. Each one acknowledges it.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} disabled={sending} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <div className="issue__source">
            <label className={`dropzone ${err('file') ? 'is-invalid' : ''} ${file ? 'has-file' : ''}`}>
              <input type="file" accept={UPLOAD_ACCEPT} onChange={pickFile} />
              <FileUp size={22} />
              {file ? (
                <span>
                  <strong>{file.name}</strong>
                  <small>{fmtSize(file.size)} · click to change</small>
                </span>
              ) : (
                <span>
                  <strong>Upload the signed copy</strong>
                  <small>PDF, JPG, PNG or Word, up to 25 MB</small>
                </span>
              )}
            </label>
            {templates.map((t) => (
              <button key={t.id} type="button" className="btn btn--ghost" onClick={() => setFilling(t)}>
                <FilePen size={16} /> Fill out the {t.name} form
              </button>
            ))}
          </div>
          {err('file') && <p className="form__error">{errors.file}</p>}

          <label className={err('title') ? 'is-invalid' : ''}>
            Title
            <input value={form.title} onChange={set('title')} placeholder="e.g. Intensified police visibility for the holidays" />
            {err('title') && <em>{errors.title}</em>}
          </label>
          <div className="form__row">
            <label>
              Type
              <select value={form.type} onChange={set('type')}>
                {types.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </label>
            <label>
              <span>Reference no. <span className="form__opt">(optional)</span></span>
              <input value={form.refNo} onChange={set('refNo')} placeholder="e.g. Memo 2026-114" />
            </label>
          </div>

          <fieldset className={`issue__to ${err('to') ? 'is-invalid' : ''}`}>
            <legend>Issue to</legend>
            <label className="form__check">
              <input type="checkbox" checked={all} onChange={() => setTo(all ? [] : departments)} /> All departments
            </label>
            <div className="issue__depts">
              {departments.map((d) => (
                <label key={d} className="form__check">
                  <input type="checkbox" checked={to.includes(d)} onChange={() => toggle(d)} /> {d}
                </label>
              ))}
            </div>
            {err('to') && <p className="form__error">{errors.to}</p>}
          </fieldset>

          <label>
            <span>Note to the departments <span className="form__opt">(optional)</span></span>
            <textarea rows={2} value={form.notes} onChange={set('notes')} />
          </label>
        </div>

        {failed && <p className="form__error modal__failed" role="alert">{failed}</p>}
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={sending}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={sending}>
            {sending ? 'Issuing…' : `Issue to ${all ? 'all departments' : `${to.length} department${to.length === 1 ? '' : 's'}`}`}
          </button>
        </footer>
      </form>
    </div>
  )
}
