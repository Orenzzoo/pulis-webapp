import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import { fmtSize } from '../../../utils/documents.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'

// Full-size photo over a dark backdrop. Closes on Escape, the × button or a click outside it.
export default function ImageViewer({ image, onClose }) {
  const closeRef = useRef(null)

  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  // Portal so the viewer covers the whole page, not just the chat pane.
  return createPortal(
    <div ref={dialogRef} className="imgview" onMouseDown={onClose} role="dialog" aria-modal="true" aria-label={image.name}>
      <header className="imgview__bar" onMouseDown={(e) => e.stopPropagation()}>
        <span className="imgview__name">
          <strong>{image.name}</strong>
          {image.size ? <small>{fmtSize(image.size)}</small> : null}
        </span>
        <a className="imgview__btn" href={image.url} download={image.name} aria-label="Download photo">
          <Download size={20} />
        </a>
        <button ref={closeRef} type="button" className="imgview__btn" onClick={onClose} aria-label="Close photo">
          <X size={22} />
        </button>
      </header>
      <img className="imgview__img" src={image.url} alt={image.name} onMouseDown={(e) => e.stopPropagation()} />
    </div>,
    document.body,
  )
}
