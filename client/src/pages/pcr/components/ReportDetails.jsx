import { useId } from 'react'
import { X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import WorkspaceDialog from '../../../components/WorkspaceDialog.jsx'
import { fmtWhen } from '../../../utils/date.js'
import { fmtTime, longDate, reportText } from '../utils/reports.js'
import '../../operations/Interventions.css'
import '../../operations/WorkspaceOperations.css'
import '../WorkspacePcr.css'

// A submitted report in the workspace: what was done, plus the group-chat text to copy again.
// The page restores focus (to the row, or the heading) once the `id` parameter is gone.
export default function ReportDetails({ report, station, onClose }) {
  const titleId = useId()

  // The X button calls onClose directly. Close the native dialog first, otherwise it is still modal
  // when the page moves focus and focus falls back to <body>.
  function closeFromButton() {
    document.getElementById(titleId)?.closest('dialog')?.close()
    onClose()
  }

  const meta = [
    report.id,
    `Prepared by ${report.preparedBy}`,
    report.notedBy && `Noted by ${report.notedBy}`,
    `Submitted ${fmtWhen(report.submittedAt)}`,
  ].filter(Boolean).join(' · ')

  return (
    <div className="ops-workspace pcr-dialog">
      <WorkspaceDialog key={report.id} labelledBy={titleId} onClose={onClose}>
        <div className="modal__card pcr-detail" onMouseDown={(e) => e.stopPropagation()}>
          <header className="pcr-detail__head">
            <div>
              <h2 id={titleId}>{longDate(report.date)}</h2>
              <p>{meta}</p>
            </div>
            <button type="button" className="modal__close" onClick={closeFromButton} aria-label="Close report details">
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div className="pcr-detail__body">
            <section>
              <h3>Activities</h3>
              <ol className="pcr-detail__activities">
                {report.activities.map((a, i) => {
                  const when = [a.time && fmtTime(a.time), a.venue, a.participants].filter(Boolean).join(' · ')
                  return (
                    <li key={i}>
                      <strong>{[a.type, a.topic].filter(Boolean).join(' – ')}</strong>
                      {when && <small>{when}</small>}
                      {a.personnel.length > 0 && <small>Personnel: {a.personnel.join(', ')}</small>}
                    </li>
                  )
                })}
              </ol>
            </section>
            <MessageBox title="Daily report" text={reportText(report, station)} workspace />
          </div>
        </div>
      </WorkspaceDialog>
    </div>
  )
}
