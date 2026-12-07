import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import InterventionDetail from './InterventionDetail.jsx'
// The dialog styles live under .ops-workspace; import them so this works on any route.
import '../Interventions.css'
import '../WorkspaceOperations.css'

export default function ReportDetails({ id, item, station, onReturn, onClose, workspace }) {
  // The X button calls onClose directly. Close the native dialog first, otherwise it is still modal
  // when the caller moves focus and focus falls back to <body>.
  function closeFromButton() {
    document.getElementById(id)?.closest('dialog')?.close()
    onClose()
  }

  const detail = (
    <div className="modal__card ops__detail" onMouseDown={(e) => e.stopPropagation()}
      role={workspace ? undefined : 'dialog'} aria-modal={workspace ? undefined : 'true'} aria-labelledby={workspace ? undefined : id}>
      <InterventionDetail key={item.id} item={item} station={station} titleId={id} workspace={workspace}
        onLogOut={onReturn && ((endAt, remarks) => onReturn(item.id, endAt, remarks))} onClose={workspace ? closeFromButton : onClose} />
    </div>
  )

  return workspace ? (
    <WorkspaceDialog key={item.id} labelledBy={id} onClose={onClose}>{detail}</WorkspaceDialog>
  ) : (
    <div className="modal" onMouseDown={onClose}>{detail}</div>
  )
}
