import { lazy, useState } from 'react'
import { Check, CornerUpLeft, PenLine, Printer, RotateCcw } from 'lucide-react'
import LazyModal from './LazyModal.jsx'
import RouteStepper from './RouteStepper.jsx'
import { fmtWhen } from '../utils/date.js'
import { CHIEF_STOP, isWaitingFor, routeSteps, stopLabel } from '../utils/routes.js'
import '../styles/routes.css'

const SignOffDialog = lazy(() => import('./SignOffDialog.jsx'))

// A document's path, top to bottom: sent → each stop → back to the sender to print. Below it,
// the actions for whoever's turn it is: the current stop approves or returns it; the sender
// resends a returned document or marks a ready one as printed.
// The Chief signs off instead of approving: the signature goes on the PDF (onSignOff gets the file).
export default function RoutePanel({ doc, mine, onApprove, onSignOff, onReturn, onResend, onPrinted }) {
  const [returning, setReturning] = useState(false)
  const [signing, setSigning] = useState(false)
  const chief = mine === CHIEF_STOP
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const myTurn = onApprove && isWaitingFor(doc, mine)
  const isSender = doc.department === mine

  async function runAction(fn) {
    if (busy || !fn) return
    setBusy(true)
    try {
      await fn()
    } finally {
      setBusy(false)
    }
  }

  async function sendBack() {
    if (busy) return
    if (!reason.trim()) return setError('Say what needs fixing so the sender knows.')
    setBusy(true)
    try {
      await onReturn(reason.trim())
      setReturning(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="route" aria-label="Path">
      <h3 className="panel__title">Path{doc.route.round > 1 ? ` · round ${doc.route.round}` : ''}</h3>
      <RouteStepper steps={routeSteps(doc)} />
      {/* Who approved and when, under the tracker */}
      <ul className="route__log">
        {doc.route.stops.filter((s) => s.by).map((s, i) => (
          <li key={i} className={`is-${s.state}`}>
            <strong>{stopLabel(s.dept)}</strong> {s.state === 'returned' ? 'returned it' : s.dept === CHIEF_STOP ? 'signed off' : 'approved'} · {s.by} · {fmtWhen(s.at)}
            {s.note && <em className="route__note"> “{s.note}”</em>}
          </li>
        ))}
      </ul>

      {myTurn && !returning && (
        <div className="detail__actions">
          {chief ? (
            <button type="button" className="btn btn--primary" disabled={busy} onClick={() => setSigning(true)}>
              <PenLine size={15} /> Sign off
            </button>
          ) : (
            <button type="button" className="btn btn--primary" disabled={busy} onClick={() => runAction(onApprove)}>
              <Check size={15} /> {busy ? 'Approving…' : `Approve for ${stopLabel(mine)}`}
            </button>
          )}
          <button type="button" className="btn btn--ghost btn--ghost-danger" disabled={busy} onClick={() => setReturning(true)}>
            <CornerUpLeft size={15} /> Return to sender
          </button>
        </div>
      )}

      {returning && (
        <div className="release">
          <label>
            What needs fixing?
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
          </label>
          {error && <p className="form__error">{error}</p>}
          <div className="detail__actions">
            <button type="button" className="btn btn--ghost" disabled={busy} onClick={() => setReturning(false)}>Cancel</button>
            <button type="button" className="btn btn--danger" disabled={busy} onClick={sendBack}>
              {busy ? 'Returning…' : `Return to ${doc.department}`}
            </button>
          </div>
        </div>
      )}

      {signing && (
        <LazyModal onClose={() => setSigning(false)}>
          <SignOffDialog
            doc={doc}
            onSign={async (file) => {
              await onSignOff(file)
              setSigning(false)
            }}
            onClose={() => setSigning(false)}
          />
        </LazyModal>
      )}

      {isSender && doc.status === 'returned' && onResend && (
        <div className="detail__result detail__result--declined">
          <span><strong>Returned:</strong> {doc.declineReason}</span>
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => runAction(onResend)}>
            <RotateCcw size={14} /> {busy ? 'Resending…' : 'Fixed, resend from the start'}
          </button>
        </div>
      )}

      {isSender && doc.status === 'ready' && onPrinted && (
        <div className="detail__result route__ready">
          <span><strong>Approved by everyone.</strong> Print it, then mark it printed.</span>
          <button type="button" className="btn btn--primary btn--sm" disabled={busy} onClick={() => runAction(onPrinted)}>
            <Printer size={14} /> {busy ? 'Saving…' : 'Mark as printed'}
          </button>
        </div>
      )}
    </section>
  )
}
