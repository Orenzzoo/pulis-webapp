import { useState } from 'react'
import { CheckCircle2, Circle } from 'lucide-react'
import DeptAvatar from './DeptAvatar.jsx'
import { fmtWhen } from '../utils/date.js'
import { ackCount, needsAcknowledging } from '../utils/issuances.js'
import '../styles/issuances.css'

// A memo or order the Chief issued: which departments got it and who has acknowledged it.
// A department it was issued to acknowledges it here (`onAcknowledge`).
export default function IssuedPanel({ doc, mine, onAcknowledge }) {
  const [busy, setBusy] = useState(false)
  const pending = needsAcknowledging(doc, mine)

  async function acknowledge() {
    if (busy || !onAcknowledge) return
    setBusy(true)
    try {
      await onAcknowledge()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="issued" aria-label="Issued to">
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
          <button type="button" className="btn btn--primary" disabled={busy} onClick={acknowledge}>
            <CheckCircle2 size={16} /> {busy ? 'Acknowledging…' : 'Acknowledge receipt'}
          </button>
        </div>
      )}
    </section>
  )
}
