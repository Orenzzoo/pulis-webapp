import { Bell, LoaderCircle, X } from 'lucide-react'
import DeptAvatar from '../components/DeptAvatar.jsx'

// Bottom-right clickable alert for incoming messages, plus a full-page centered loading
// overlay while transitioning into the target conversation. Shows department only (no body
// text) so sensitive chat text does not flash across a shared station screen.
export default function MessageToast({ toast, onOpen, onDismiss }) {
  if (!toast) return null
  if (toast.opening) {
    return (
      <div className="chat-loading" role="status" aria-live="polite" aria-busy="true">
        <div className="chat-loading__card">
          <DeptAvatar dept={toast.from} size={52} />
          <strong>Opening {toast.from}</strong>
          <span className="chat-loading__sub">
            <LoaderCircle size={18} className="msg-toast__spin" aria-hidden="true" />
            Loading conversation…
          </span>
        </div>
      </div>
    )
  }

  const label = `${toast.count > 1 ? `${toast.count} new messages` : 'New message'} from ${toast.from}`
  return (
    <div className="msg-toast" role="status" aria-live="polite">
      <button type="button" className="msg-toast__body" onClick={() => onOpen(toast.from)}>
        <DeptAvatar dept={toast.from} size={36} />
        <span className="msg-toast__text">
          <strong>{label}</strong>
          <small><Bell size={12} aria-hidden="true" /> Click to open chat</small>
        </span>
      </button>
      <button type="button" className="msg-toast__close" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  )
}
