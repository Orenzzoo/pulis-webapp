import { useId, useRef, useState } from 'react'
import { Download, ExternalLink, Eye, FileText, X } from 'lucide-react'
import { documentPreviewKind, fmtSize } from '../utils/documents.js'
import DocumentPreviewSurface from './DocumentPreviewSurface.jsx'
import WorkspaceDialog from './WorkspaceDialog.jsx'
import './WorkspaceDocumentDialogs.css'

// A file the browser can't preview inline (a live storage link, a .docx) gets an Open link
// instead, so nothing the old View link opened is lost. A live file whose signed link didn't load
// has no url: it says so instead of offering links that go nowhere.
export default function DocumentAttachment({ file, onView, onDownload }) {
  const [previewing, setPreviewing] = useState(false)
  const previewButton = useRef(null)
  const previewTitle = useId()

  function closePreview() {
    setPreviewing(false)
    previewButton.current?.focus()
  }

  return (
    <section className="document-attachment" aria-label="Attachment">
      <h3 className="detail__history-title">Attachment</h3>
      {file ? (
        <>
          <div className="document-attachment__file">
            <FileText size={18} aria-hidden="true" />
            <div><strong>{file.name}</strong><small>{fmtSize(file.size)}</small></div>
          </div>
          {file.url ? <div className="document-attachment__actions">
            {documentPreviewKind(file) && (
              <button type="button" className="btn btn--ghost" ref={previewButton} onClick={() => { onView?.(); setPreviewing(true) }}>
                <Eye size={15} aria-hidden="true" /> Preview
              </button>
            )}
            {!documentPreviewKind(file) && file.url && (
              <a className="btn btn--ghost" href={file.url} onClick={onView} target="_blank" rel="noreferrer">
                <ExternalLink size={15} aria-hidden="true" /> Open
              </a>
            )}
            <a className="btn btn--ghost" href={file.url} onClick={onDownload} download={file.name}>
              <Download size={15} aria-hidden="true" /> Download
            </a>
          </div> : <p className="form__note">File link unavailable. Reload the page to try again.</p>}
        </>
      ) : <div className="document-attachment__file"><FileText size={18} aria-hidden="true" /><small>No file attached to this sample record.</small></div>}
      {previewing && (
        <WorkspaceDialog labelledBy={previewTitle} onClose={closePreview}>
          <div className="modal__card modal__card--wide document-preview-window">
            <header className="modal__head">
              <div><h2 id={previewTitle}>File preview</h2><p>{file.name}</p></div>
              <button type="button" className="modal__close" aria-label="Close preview" onClick={closePreview}><X size={20} /></button>
            </header>
            <DocumentPreviewSurface file={file} title={`Preview of ${file.name}`} />
            <footer className="modal__foot">
              <a className="btn btn--ghost" href={file.url} onClick={onView} target="_blank" rel="noreferrer">
                <ExternalLink size={15} aria-hidden="true" /> Open in new tab
              </a>
              <a className="btn btn--primary" href={file.url} onClick={onDownload} download={file.name}>
                <Download size={15} aria-hidden="true" /> Download
              </a>
            </footer>
          </div>
        </WorkspaceDialog>
      )}
    </section>
  )
}
