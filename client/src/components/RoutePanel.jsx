import { lazy, useRef, useState } from 'react'
import { Check, CornerUpLeft, PenLine, Printer, RotateCcw } from 'lucide-react'
import LazyModal from './LazyModal.jsx'
import RouteStepper from './RouteStepper.jsx'
import { fmtWhen } from '../utils/date.js'
import { CHIEF_STOP, isWaitingFor, routeSteps, stopLabel } from '../utils/routes.js'
import { focusRecordHeading } from '../utils/recordFocus.js'
import { usePendingAction, useRecordForm } from '../utils/usePendingAction.js'
import '../styles/routes.css'

const SignOffDialog = lazy(() => import('./SignOffDialog.jsx'))

// A document's path, top to bottom: sent → each stop → back to the sender to print. Below it,
// the actions for whoever's turn it is: the current stop approves or returns it; the sender
// resends a returned document or marks a ready one as printed.
// The Chief signs off instead of approving: the signature goes on the PDF (onSignOff gets the file).
// Every action shows while it runs and blocks a second click; the return form and the sign-off
// dialog close once the step goes through and stay open, as filled in, when it fails.
export default function RoutePanel({ doc, mine, onApprove, onSignOff, onReturn, onResend, onPrinted }) {
  const [form, openForm, closeForm] = useRecordForm(doc.history.length) // null | 'return' | 'sign'
  const returning = form === 'return'
  const signing = form === 'sign'
  const section = useRef(null)
  // Locked per document, so the sign-off dialog and a reopened inspector share it. The button
  // that was clicked is gone once the step goes through: focus the heading then, and only then.
  const { busy, error: failed, run, clearError } = usePendingAction(`document:${doc.id}`, {
    version: doc.history.length,
    onSuccess: () => focusRecordHeading(section.current),
  })
  const chief = mine === CHIEF_STOP
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const myTurn = onApprove && isWaitingFor(doc, mine)
  const isSender = doc.department === mine

  function sendBack() {
    if (busy) return
    if (!reason.trim()) return setError('Say what needs fixing so the sender knows.')
    setError('')
    run('return', () => onReturn(reason.trim()))
  }

  function cancelReturn() {
    closeForm()
    clearError()
  }

  const actionError = failed && !returning && <p className="form__error" role="alert">{failed}</p>

  return (
    <section className="route" aria-label="Path" ref={section}>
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

      {actionError}
      {myTurn && !returning && (
        <div className="detail__actions">
          {chief ? (
            <button className="btn btn--primary" onClick={() => openForm('sign')} disabled={Boolean(busy)}>
              <PenLine size={15} /> {busy === 'sign' ? 'Signing…' : 'Sign off'}
            </button>
          ) : (
            <button className="btn btn--primary" onClick={() => run('approve', onApprove)} disabled={Boolean(busy)} aria-busy={busy === 'approve'}>
              <Check size={15} /> {busy === 'approve' ? 'Approving…' : `Approve for ${stopLabel(mine)}`}
            </button>
          )}
          <button className="btn btn--ghost btn--ghost-danger" onClick={() => openForm('return')} disabled={Boolean(busy)}>
            <CornerUpLeft size={15} /> {busy === 'return' ? 'Returning…' : 'Return to sender'}
          </button>
        </div>
      )}

      {returning && (
        <div className="release">
          <label>
            What needs fixing?
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} readOnly={Boolean(busy)} autoFocus />
          </label>
          {(error || failed) && <p className="form__error" role="alert">{error || failed}</p>}
          <div className="detail__actions">
            <button className="btn btn--ghost" onClick={cancelReturn} disabled={Boolean(busy)}>Cancel</button>
            <button className="btn btn--danger" onClick={sendBack} disabled={Boolean(busy)} aria-busy={Boolean(busy)}>
              {busy ? 'Returning…' : `Return to ${doc.department}`}
            </button>
          </div>
        </div>
      )}

      {signing && (
        <LazyModal onClose={closeForm}>
          <SignOffDialog doc={doc} onSign={onSignOff} onClose={closeForm} />
        </LazyModal>
      )}

      {isSender && doc.status === 'returned' && onResend && (
        <div className="detail__result detail__result--declined">
          <span><strong>Returned:</strong> {doc.declineReason}</span>
          <button className="btn btn--primary btn--sm" onClick={() => run('resend', onResend)} disabled={Boolean(busy)} aria-busy={busy === 'resend'}>
            <RotateCcw size={14} /> {busy === 'resend' ? 'Resending…' : 'Fixed, resend from the start'}
          </button>
        </div>
      )}

      {isSender && doc.status === 'ready' && onPrinted && (
        <div className="detail__result route__ready">
          <span><strong>Approved by everyone.</strong> Print it, then mark it printed.</span>
          <button className="btn btn--primary btn--sm" onClick={() => run('printed', onPrinted)} disabled={Boolean(busy)} aria-busy={busy === 'printed'}>
            <Printer size={14} /> {busy === 'printed' ? 'Saving…' : 'Mark as printed'}
          </button>
        </div>
      )}
    </section>
  )
}
