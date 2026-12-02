import { useState } from 'react'
import { documentPreviewKind } from '../utils/documents.js'

export default function DocumentPreviewSurface({ file, title }) {
  const [failed, setFailed] = useState(false)
  const kind = documentPreviewKind(file)

  return (
    <div className={`document-preview-surface${kind === 'pdf' ? ' has-pdf' : ''}`}>
      {kind === 'pdf' ? (
        <>
          <iframe src={file.url} title={title} />
          <p className="document-preview-surface__hint">If the preview is blank, download the PDF to open it.</p>
        </>
      ) : kind === 'image' && !failed ? (
        <img src={file.url} alt={title} onError={() => setFailed(true)} />
      ) : file.type === 'application/pdf' ? (
        <p>This browser cannot preview the PDF. Download it to open it.</p>
      ) : (
        <p>This file could not be previewed. Download it to open it.</p>
      )}
    </div>
  )
}
