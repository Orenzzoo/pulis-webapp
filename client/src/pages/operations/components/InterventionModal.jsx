import InterventionDetail from './InterventionDetail.jsx'

// One intervention in a modal: details, log-out, and the reports to copy.
export default function InterventionModal({ item, station, onLogOut, onClose }) {
  return (
    <div className="modal" onMouseDown={onClose}>
      <div className="modal__card ops__detail" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <InterventionDetail key={item.id} item={item} station={station} onLogOut={onLogOut} onClose={onClose} />
      </div>
    </div>
  )
}
