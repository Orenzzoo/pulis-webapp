import { useState } from 'react'
import { FileText, Search, X } from 'lucide-react'
import { DOC_STATUS, matchesDocSearch } from '../../../utils/documents.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'

// Pick one of the documents this department may share (see attachableDocuments).
export default function AttachDocumentModal({ documents, typeLabel, onPick, onClose }) {
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  const [query, setQuery] = useState('')
  const shown = documents
    .filter((d) => matchesDocSearch(d, query))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="attach-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="attach-title">Attach a document</h2>
            <p>Documents your department can share.</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="docpick">
          <label className="convlist__search">
            <Search size={16} />
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title or ref no." aria-label="Search documents" />
          </label>
          <ul>
            {shown.map((d) => (
              <li key={d.id}>
                <button type="button" className="docpick__item" onClick={() => onPick(d)}>
                  <FileText size={18} />
                  <span>
                    <strong>{d.title}</strong>
                    <small>{d.refNo || d.id} · {typeLabel(d.type)} · {d.department}</small>
                  </span>
                  <span className={`status status--${d.status}`}>{DOC_STATUS[d.status]}</span>
                </button>
              </li>
            ))}
            {shown.length === 0 && (
              <li className="convlist__none">{documents.length ? 'No documents match.' : 'No documents to share yet.'}</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
