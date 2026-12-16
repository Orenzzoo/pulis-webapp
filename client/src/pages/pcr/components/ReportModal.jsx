import { X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import { fmtWhen } from '../../../utils/date.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import { longDate, reportText } from '../utils/reports.js'

// A submitted report, ready to copy into the group chat again.
export default function ReportModal({ report, station, onClose }) {
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()
  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card pcr__view"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pcr-view-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="pcr-view-title">{longDate(report.date)}</h2>
            <p>{report.id} · submitted by {report.preparedBy} · {fmtWhen(report.submittedAt)}</p>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>
        <div className="pcr__viewbody">
          <MessageBox title="Daily report" text={reportText(report, station)} />
        </div>
      </div>
    </div>
  )
}
