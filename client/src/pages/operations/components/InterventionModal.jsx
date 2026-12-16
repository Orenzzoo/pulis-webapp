import InterventionDetail from './InterventionDetail.jsx'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'

// One intervention in a modal: details, log-out, and the reports to copy.
export default function InterventionModal({ item, station, onLogOut, onClose }) {
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  return (
    <div className="modal" onMouseDown={onClose}>
      <div ref={dialogRef} className="modal__card ops__detail" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Intervention details">
        <InterventionDetail key={item.id} item={item} station={station} onLogOut={onLogOut} onClose={onClose} />
      </div>
    </div>
  )
}
