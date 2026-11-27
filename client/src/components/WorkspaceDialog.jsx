import { useEffect, useRef } from 'react'

export default function WorkspaceDialog({ labelledBy, onClose, children }) {
  const dialog = useRef(null)
  const backdropPress = useRef(false)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  function close() {
    dialog.current?.close()
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      className="modal workspace-dialog"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onPointerDown={(event) => {
        backdropPress.current = event.isPrimary && event.button === 0 && event.target === event.currentTarget
      }}
      onPointerUp={(event) => {
        backdropPress.current &&= document.elementFromPoint(event.clientX, event.clientY) === event.currentTarget
      }}
      onPointerCancel={() => { backdropPress.current = false }}
      onClick={(event) => {
        const dismiss = backdropPress.current && event.target === event.currentTarget
        backdropPress.current = false
        if (dismiss) close()
      }}
    >
      {children}
    </dialog>
  )
}
