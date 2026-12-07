import { useEffect, useId, useRef } from 'react'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'

// Shown when a layout switch would clear a draft. Keep editing is the default; Escape, the
// backdrop and Keep editing all leave the draft, the layout and the URL as they were.
export default function DiscardDraftDialog({ workspace, onKeep, onDiscard }) {
  const titleId = useId()
  const keepButton = useRef(null)
  const card = useRef(null)

  useEffect(() => {
    keepButton.current?.focus()
  }, [])

  // Classic has no native modal. Listen on the document so Escape and Tab still work when a click
  // inside the card (or on the backdrop) left focus on <body>; Tab stays on the two buttons.
  useEffect(() => {
    if (workspace) return undefined
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onKeep()
      } else if (e.key === 'Tab') {
        const buttons = card.current.querySelectorAll('button')
        const first = buttons[0]
        const last = buttons[buttons.length - 1]
        const active = document.activeElement
        const onButton = [...buttons].includes(active)
        if (!onButton || (e.shiftKey && active === first) || (!e.shiftKey && active === last)) {
          e.preventDefault()
          const target = e.shiftKey ? last : first
          target.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [workspace, onKeep])

  const body = (
    <div className="modal__card pcr-discard" ref={card} onMouseDown={(e) => e.stopPropagation()}
      role={workspace ? undefined : 'alertdialog'} aria-modal={workspace ? undefined : 'true'}
      aria-labelledby={workspace ? undefined : titleId} tabIndex={workspace ? undefined : -1}>
      <header className="modal__head">
        <div>
          <h2 id={titleId}>Discard this draft?</h2>
          <p>Switching views clears the report you are writing. Submitted reports are kept.</p>
        </div>
      </header>
      <footer className="modal__foot">
        <button type="button" ref={keepButton} className="btn btn--ghost" onClick={onKeep}>Keep editing</button>
        <button type="button" className="btn btn--primary" onClick={onDiscard}>Discard and switch</button>
      </footer>
    </div>
  )

  return workspace ? (
    <div className="ops-workspace pcr-dialog">
      <WorkspaceDialog labelledBy={titleId} onClose={onKeep}>{body}</WorkspaceDialog>
    </div>
  ) : (
    <div className="modal" onMouseDown={onKeep}>{body}</div>
  )
}
