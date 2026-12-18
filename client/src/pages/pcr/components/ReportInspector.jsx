import { X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import { fmtWhen } from '../../../utils/date.js'
import { activitiesLabel, fmtTime, longDate, reportText } from '../utils/reports.js'

// A submitted report in the Concept B inspector: who and when, what was done, and the exact
// group-chat text to copy again. Nothing here changes a report, for PCR or the Chief.
export default function ReportInspector({ report: r, station, onClose }) {
  return (
    <aside className="detail pcrx-detail" aria-label={`Report ${r.id}`}>
      <header className="detail__head">
        <div>
          <small>{r.id} · {activitiesLabel(r.activities.length)}</small>
          <h2 tabIndex={-1}>{longDate(r.date)}</h2>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close report">
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <dl className="detail__facts">
        <dt>Prepared by</dt>
        <dd>{r.preparedBy}</dd>
        {r.notedBy && (
          <>
            <dt>Noted by</dt>
            <dd>{r.notedBy}</dd>
          </>
        )}
        <dt>Submitted</dt>
        <dd>{r.submittedAt ? fmtWhen(r.submittedAt) : '—'}</dd>
      </dl>

      <section className="pcrx-detail__acts" aria-label="Activities">
        <h3>Activities</h3>
        <ol>
          {r.activities.map((a, i) => {
            const where = [a.time && fmtTime(a.time), a.venue, a.participants].filter(Boolean).join(' · ')
            return (
              <li key={i}>
                <strong>{[a.type, a.topic].filter(Boolean).join(' – ')}</strong>
                {where && <small>{where}</small>}
                {a.personnel.length > 0 && <small>Personnel: {a.personnel.join(', ')}</small>}
                {a.details && <small>{a.details}</small>}
              </li>
            )
          })}
        </ol>
      </section>

      <MessageBox title="Group-chat report" text={reportText(r, station)} workspace />
    </aside>
  )
}
