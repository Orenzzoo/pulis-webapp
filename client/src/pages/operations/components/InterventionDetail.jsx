import { useId, useRef, useState } from 'react'
import { LogOut, X } from 'lucide-react'
import MessageBox from '../../../components/MessageBox.jsx'
import { fmtWhen, todayInput } from '../../../utils/date.js'
import {
  fmtDuration,
  isOngoing,
  loginMessage,
  logoutMessage,
  nowTimeInput,
  sectorLabel,
  toIso,
} from '../utils/interventions.js'

function LogOutForm({ item, onLogOut, onCancel, workspace }) {
  const [date, setDate] = useState(todayInput())
  const [time, setTime] = useState(nowTimeInput())
  const [remarks, setRemarks] = useState('')
  const [error, setError] = useState('')
  const titleId = useId()
  const errorId = useId()
  const dateInput = useRef(null)
  const timeInput = useRef(null)

  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    if (!date || !time) {
      setError('Enter the time the team got back.')
      const missingInput = date ? timeInput : dateInput
      missingInput.current?.focus()
      return
    }
    const endAt = toIso(date, time)
    if (new Date(endAt) <= new Date(item.startAt)) {
      setError(workspace ? 'Return time must be after departure.' : 'Time back must be after the time out.')
      timeInput.current?.focus()
      return
    }
    setError('')
    setSaving(true)
    try {
      await onLogOut(endAt, remarks.trim())
    } catch (err) {
      setError(err?.message || 'Could not log out team.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="release" onSubmit={submit} noValidate aria-labelledby={workspace ? titleId : undefined}>
      {workspace && <h3 id={titleId}>Record team return</h3>}
      <div className="form__row">
        <label>
          {workspace ? 'Return date' : 'Date back'}
          <input ref={dateInput} autoFocus={workspace} type="date" value={date} aria-required="true"
            aria-invalid={Boolean(error && !date)} aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setDate(e.target.value)
              setError('')
            }} />
        </label>
        <label>
          {workspace ? 'Return time' : 'Time back'}
          <input ref={timeInput} type="time" value={time} aria-required="true"
            aria-invalid={Boolean(error && date)} aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setTime(e.target.value)
              setError('')
            }} />
        </label>
      </div>
      <label>
        {workspace ? <span>Remarks <span className="form__opt">(optional)</span></span> : 'Remarks'}
        <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. No untoward incident." />
      </label>
      {error && <p id={errorId} className="form__error" role="alert">{error}</p>}
      <div className="detail__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Saving return…' : workspace ? 'Confirm return' : 'Log out team'}</button>
      </div>
    </form>
  )
}

export default function InterventionDetail({ item, station, titleId, workspace, onLogOut, onClose }) {
  const [loggingOut, setLoggingOut] = useState(false)
  const ongoing = isOngoing(item)
  const [msg, setMsg] = useState(ongoing ? 'in' : 'out')
  const [returned, setReturned] = useState(false)
  const reportSelect = useRef(null)
  const returnAction = useRef(null)

  const body = (
    <>
      <dl className="detail__facts">
        <dt>Location</dt>
        <dd>{item.location}</dd>
        <dt>{workspace ? 'Departure' : 'Time out'}</dt>
        <dd>{fmtWhen(item.startAt)}</dd>
        <dt>{workspace ? 'Return' : 'Time back'}</dt>
        <dd>{ongoing ? (workspace ? 'Team is still out' : '—') : `${fmtWhen(item.endAt)} (${fmtDuration(item.startAt, item.endAt)})`}</dd>
        <dt>Supervisor</dt>
        <dd>{item.commander}</dd>
        <dt>Team leader</dt>
        <dd>{item.teamLeader}</dd>
        <dt>Patrollers</dt>
        <dd>
          {item.dutyGroup && <strong className="detail__group">{item.dutyGroup}</strong>}
          {item.patrollers.join(', ')}
        </dd>
        {item.mobile && (
          <>
            <dt>Mobile unit</dt>
            <dd>{item.mobile}</dd>
          </>
        )}
        {!ongoing && item.remarks && (
          <>
            <dt>Remarks</dt>
            <dd>{item.remarks}</dd>
          </>
        )}
      </dl>

      {ongoing && onLogOut && !loggingOut && (
        <div className="detail__actions">
          <button ref={returnAction} className="btn btn--primary" onClick={() => setLoggingOut(true)}>
            <LogOut size={15} aria-hidden="true" /> {workspace ? 'Record team return' : 'Team is back – log out'}
          </button>
        </div>
      )}

      {loggingOut && (
        <LogOutForm
          item={item}
          workspace={workspace}
          onLogOut={async (endAt, remarks) => {
            await onLogOut(endAt, remarks)
            setLoggingOut(false)
            setMsg('out')
            setReturned(true)
            if (workspace) requestAnimationFrame(() => reportSelect.current?.focus())
          }}
          onCancel={() => {
            setLoggingOut(false)
            if (workspace) requestAnimationFrame(() => returnAction.current?.focus())
          }}
        />
      )}

      {!ongoing && (
        <div className="segmented ops-report-select" role="group" aria-label="Report to copy">
          <button type="button" className={msg === 'in' ? 'is-active' : ''} aria-pressed={msg === 'in'} onClick={() => setMsg('in')}>Log-in report</button>
          <button ref={reportSelect} type="button" className={msg === 'out' ? 'is-active' : ''} aria-pressed={msg === 'out'} onClick={() => setMsg('out')}>Log-out report</button>
        </div>
      )}
      {msg === 'in' || ongoing ? (
        <MessageBox title="Log-in report for the group chat" text={loginMessage(item, station)} workspace={workspace} />
      ) : (
        <MessageBox title="Log-out report for the group chat" text={logoutMessage(item, station)} workspace={workspace} />
      )}

      <p className="detail__foot">Logged by {item.loggedBy}</p>
    </>
  )

  return (
    <aside className="detail" aria-label={`Intervention ${item.id}`}>
      <header className="detail__head">
        <div>
          <small>{item.id} · {sectorLabel(item)}</small>
          <h2 id={titleId}>{item.activity}</h2>
          <span className={`status status--${ongoing ? 'ongoing' : 'completed'}`} role={workspace ? 'status' : undefined}>
            {ongoing ? `Out for ${fmtDuration(item.startAt)}` : workspace ? (returned ? 'Return recorded' : 'Returned') : 'Back'}
          </span>
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      {workspace ? <section className="ops-detail-body" aria-label="Report details" tabIndex={0}>{body}</section> : body}
    </aside>
  )
}
