import { Bell, X } from 'lucide-react'
import DeptAvatar from '../components/DeptAvatar.jsx'

// Bottom-right clickable alert for incoming messages. Shows department only (no body text)
// so sensitive chat text does not flash across a shared station screen.
export default function MessageToast({ toast, onOpen, onDismiss }) {
  if (!toast) return null
  const label = toast.count > 1 ? `${toast.count} new messages` : 'New message'
  return (
    <div className="msg-toast" role="status" aria-live="polite">
      <button type="button" className="msg-toast__body" onClick={() => onOpen(toast.from)}>
        <DeptAvatar dept={toast.from} size={36} />
        <span className="msg-toast__text">
          <strong>{label} from {toast.from}</strong>
          <small><Bell size={12} aria-hidden="true" /> Click to open chat</small>
        </span>
      </button>
      <button type="button" className="msg-toast__close" onClick={onDismiss} aria-label="Dismiss notification">
        <X size={16} />
      </button>
    </div>
  )
}
