import { useState } from 'react'
import { FileUp, X } from 'lucide-react'
import { fmtSize } from '../utils/documents.js'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import '../WorkspaceDocumentDialogs.css'

const MAX_BYTES = 25 * 1024 * 1024 // matches the Tech Design upload limit
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.docx'

export default function UploadDocumentModal({ department, docTypes, onUpload, onClose, workspace = false }) {
  const [form, setForm] = useState({ title: '', type: docTypes[0]?.id ?? '', refNo: '', notes: '' })
  const [file, setFile] = useState(null)
  const [tried, setTried] = useState(false)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  function pickFile(e) {
    const picked = e.target.files[0] ?? null
    setFile(picked)
    // Prefill the title from the file name if it's still empty.
    if (picked && !form.title.trim()) {
      setForm((f) => ({ ...f, title: picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }))
    }
  }

  const errors = {
    file: (!file && 'Choose a file to upload') || (file.size > MAX_BYTES && 'File is larger than 25 MB'),
    title: !form.title.trim() && 'Required',
  }
  const valid = !Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]

  function submit(e) {
    e.preventDefault()
    setTried(true)
    if (!valid) return
    onUpload({ ...form, title: form.title.trim(), refNo: form.refNo.trim(), notes: form.notes.trim() }, file)
  }

  const card = (
      <form
        className={`modal__card${workspace ? ' document-upload-window' : ''}`}
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
        role={workspace ? undefined : 'dialog'}
        aria-modal={workspace ? undefined : 'true'}
        aria-labelledby={workspace ? undefined : 'upload-title'}
      >
        <header className="modal__head">
          <div>
            <h2 id="upload-title">Upload a document</h2>
            <p>{workspace ? `New documents start in review under ${department}.` : `It goes in for review under ${department}.`}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="form">
          <label className={`dropzone ${err('file') ? 'is-invalid' : ''} ${file ? 'has-file' : ''}`}>
            <input type="file" accept={ACCEPT} onChange={pickFile} aria-label={workspace ? 'Choose a file' : undefined} aria-invalid={Boolean(err('file'))} />
            <FileUp size={22} />
            {file ? (
              <span>
                <strong>{file.name}</strong>
                <small>{fmtSize(file.size)} · click to change</small>
              </span>
            ) : (
              <span>
                <strong>Choose a file</strong>
                <small>PDF, JPG, PNG or Word, up to 25 MB</small>
              </span>
            )}
          </label>
          {err('file') && <p className="form__error" role="alert">{errors.file}</p>}

          <label className={err('title') ? 'is-invalid' : ''}>
            Title
            <input value={form.title} onChange={set('title')} placeholder="e.g. Weekly Accomplishment Report" aria-invalid={Boolean(err('title'))} />
            {err('title') && <em>{errors.title}</em>}
          </label>
          <div className="form__row">
            <label>
              Type
              <select value={form.type} onChange={set('type')}>
                {docTypes.map((t) => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Reference no. <span className="form__opt">(optional)</span></span>
              <input value={form.refNo} onChange={set('refNo')} placeholder="e.g. MO 22-118" />
            </label>
          </div>
          <label>
            <span>Notes for the reviewer <span className="form__opt">(optional)</span></span>
            <textarea rows={3} value={form.notes} onChange={set('notes')} />
          </label>
        </div>

        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary">Upload</button>
        </footer>
      </form>
  )

  return workspace ? (
    <WorkspaceDialog labelledBy="upload-title" onClose={onClose}>{card}</WorkspaceDialog>
  ) : <div className="modal" onMouseDown={onClose}>{card}</div>
}
