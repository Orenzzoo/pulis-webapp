import { useEffect, useRef, useState } from 'react'
import { LogOut, X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import ReturnForm from './ReturnForm.jsx'
import { useRecordForm, usePendingAction } from '../../../utils/usePendingAction.js'
import { fmtManilaClock, fmtManilaWhen } from '../utils/manilaTime.js'
import { fmtDuration, isOngoing, loginMessage, logoutMessage, sectorLabel } from '../utils/interventions.js'

// One team in the Concept B inspector: when it went out (and came back), the next step, the team,
// and the group-chat report to copy. Recording a return is locked per report for the whole tab
// (utils/actionLocks.js), so closing and reopening the panel mid-save can't record it twice.
// `readOnly` is the Chief's view: no return.
export default function InterventionInspector({ item, station, now, readOnly, onReturn, onClose }) {
  const out = isOngoing(item)
  const version = out ? 0 : 1
  const reportSwitch = useRef(null)
  const returnButton = useRef(null)
  const [choice, setChoice] = useState(null)
  // Where focus goes once the button it was on has gone: back to Record team return after Cancel,
  // to the report switch after a return is saved.
  const focusNext = useRef(null)
  useEffect(() => {
    const target = { return: returnButton, report: reportSwitch }[focusNext.current]?.current
    if (!target) return
    focusNext.current = null
    target.focus()
  })
  const msg = out ? 'in' : choice ?? 'out'
  const [form, openForm, closeForm] = useRecordForm(version)
  const action = usePendingAction(`intervention:${item.id}`, {
    version,
    // The report now has a return: show the log-out report, ready to copy.
    onSuccess: () => {
      focusNext.current = 'report'
      setChoice('out')
    },
  })
  const nowIso = now.toISOString()

  function cancel() {
    focusNext.current = 'return'
    closeForm()
    action.clearError()
  }

  return (
    <aside className="detail opsx-detail" aria-label={`Intervention ${item.id}`}>
      <header className="detail__head">
        <div>
          <small>{item.id} · {sectorLabel(item)}</small>
          <h2>{item.activity}</h2>
          <span className={`status status--${out ? 'ongoing' : 'completed'}`}>{out ? 'Out now' : 'Back'}</span>
        </div>
        <button type="button" className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="opsx-time">
        <span>{out ? 'Out since' : 'Out and back'}</span>
        <strong>{out ? fmtManilaWhen(item.startAt, now) : `${fmtManilaWhen(item.startAt, now)} – ${fmtManilaClock(item.endAt)}`}</strong>
        <small>{out ? `${fmtDuration(item.startAt, nowIso)} so far` : `${fmtDuration(item.startAt, item.endAt)} in total`}</small>
      </div>

      {out && !readOnly && (form ? (
        <ReturnForm startAt={item.startAt} busy={Boolean(action.busy)} error={action.error}
          onEdit={action.clearError} onCancel={cancel}
          onSubmit={(endAt, remarks) => action.run('return', () => onReturn(item.id, endAt, remarks))} />
      ) : (
        <div className="opsx-next">
          <button ref={returnButton} type="button" className="btn btn--primary" disabled={Boolean(action.busy)} onClick={() => openForm('return')}>
            <LogOut size={15} aria-hidden="true" /> {action.busy ? 'Saving return…' : 'Record team return'}
          </button>
          {action.error && <p className="form__error" role="alert">{action.error}</p>}
        </div>
      ))}

      <dl className="detail__facts">
        <dt>Location</dt>
        <dd>{item.location}</dd>
        <dt>Supervisor</dt>
        <dd>{item.commander}</dd>
        <dt>Team leader</dt>
        <dd>{item.teamLeader}</dd>
        <dt>Patrollers</dt>
        <dd>
          {item.dutyGroup && <strong className="detail__group">{item.dutyGroup}</strong>}
          {item.patrollers.join(', ')}
        </dd>
        <dt>Mobile unit</dt>
        <dd>{item.mobile || 'None'}</dd>
        {!out && item.remarks && (
          <>
            <dt>Remarks</dt>
            <dd>{item.remarks}</dd>
          </>
        )}
      </dl>

      {!out && (
        <div className="segmented opsx-switch" role="group" aria-label="Report to copy">
          <button type="button" className={msg === 'in' ? 'is-active' : ''} aria-pressed={msg === 'in'} onClick={() => setChoice('in')}>Log-in report</button>
          <button ref={reportSwitch} type="button" className={msg === 'out' ? 'is-active' : ''} aria-pressed={msg === 'out'} onClick={() => setChoice('out')}>Log-out report</button>
        </div>
      )}
      {msg === 'in'
        ? <MessageBox key="in" title="Log-in report for the group chat" text={loginMessage(item, station)} workspace />
        : <MessageBox key="out" title="Log-out report for the group chat" text={logoutMessage(item, station)} workspace />}

      {item.loggedBy && <p className="detail__foot">Logged by {item.loggedBy}</p>}
    </aside>
  )
}
