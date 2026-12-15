import { useRef } from 'react'
import { CheckCircle2, Circle } from 'lucide-react'
import DeptAvatar from './DeptAvatar.jsx'
import { fmtWhen } from '../utils/date.js'
import { ackCount, needsAcknowledging } from '../utils/issuances.js'
import { focusRecordHeading } from '../utils/recordFocus.js'
import { usePendingAction } from '../utils/usePendingAction.js'
import '../styles/issuances.css'

// A memo or order the Chief issued: which departments got it and who has acknowledged it.
// A department it was issued to acknowledges it here (`onAcknowledge`).
export default function IssuedPanel({ doc, mine, onAcknowledge }) {
  const pending = needsAcknowledging(doc, mine)
  const section = useRef(null)
  const { busy, error, run } = usePendingAction(`document:${doc.id}`, {
    version: doc.history.length,
    onSuccess: () => focusRecordHeading(section.current),
  })

  return (
    <section className="issued" aria-label="Issued to" ref={section}>
      <header className="issued__head">
        <strong>Issued to {doc.recipients.length} department{doc.recipients.length === 1 ? '' : 's'}</strong>
        <span>{ackCount(doc)} of {doc.recipients.length} acknowledged</span>
      </header>
      <ul className="issued__list">
        {doc.recipients.map((r) => (
          <li key={r.dept} className={r.dept === mine ? 'is-mine' : ''}>
            <DeptAvatar dept={r.dept} size={24} />
            <span>
              <strong>{r.dept}</strong>
              <small>{r.acknowledgedAt ? `${r.acknowledgedBy} · ${fmtWhen(r.acknowledgedAt)}` : 'Not acknowledged yet'}</small>
            </span>
            {r.acknowledgedAt ? (
              <CheckCircle2 size={18} className="issued__ok" aria-label="Acknowledged" />
            ) : (
              <Circle size={18} className="issued__wait" aria-label="Waiting" />
            )}
          </li>
        ))}
      </ul>
      {pending && onAcknowledge && (
        <div className="issued__ack">
          <p>Read it, then let the Chief know {mine} has received it.</p>
          {error && <p className="form__error" role="alert">{error}</p>}
          <button className="btn btn--primary" onClick={() => run('acknowledge', onAcknowledge)} disabled={Boolean(busy)} aria-busy={Boolean(busy)}>
            <CheckCircle2 size={16} /> {busy ? 'Acknowledging…' : 'Acknowledge receipt'}
          </button>
        </div>
      )}
    </section>
  )
}
