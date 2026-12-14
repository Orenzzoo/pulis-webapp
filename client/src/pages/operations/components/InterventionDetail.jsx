import { useState } from 'react'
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

function LogOutForm({ item, onLogOut, onCancel }) {
  const [date, setDate] = useState(todayInput())
  const [time, setTime] = useState(nowTimeInput())
  const [remarks, setRemarks] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (saving) return
    if (!date || !time) return setError('Enter the time the team got back.')
    const endAt = toIso(date, time)
    if (new Date(endAt) <= new Date(item.startAt)) return setError('Time back must be after the time out.')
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
    <div className="release">
      <div className="form__row">
        <label>
          Date back
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Time back
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
      </div>
      <label>
        Remarks
        <textarea rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="e.g. No untoward incident." />
      </label>
      {error && <p className="form__error" role="alert">{error}</p>}
      <div className="detail__actions">
        <button className="btn btn--ghost" disabled={saving} onClick={onCancel}>Cancel</button>
        <button className="btn btn--primary" disabled={saving} onClick={submit}>
          {saving ? 'Logging out…' : 'Log out team'}
        </button>
      </div>
    </div>
  )
}

export default function InterventionDetail({ item, station, onLogOut, onClose }) {
  const [loggingOut, setLoggingOut] = useState(false)
  const ongoing = isOngoing(item)
  const [msg, setMsg] = useState(ongoing ? 'in' : 'out')

  return (
    <aside className="detail" aria-label={`Intervention ${item.id}`}>
      <header className="detail__head">
        <div>
          <small>{item.id} · {sectorLabel(item)}</small>
          <h2>{item.activity}</h2>
          <span className={`status status--${ongoing ? 'ongoing' : 'completed'}`}>
            {ongoing ? `Out for ${fmtDuration(item.startAt)}` : 'Back'}
          </span>
        </div>
        <button className="modal__close" onClick={onClose} aria-label="Close details">
          <X size={20} />
        </button>
      </header>

      <dl className="detail__facts">
        <dt>Location</dt>
        <dd>{item.location}</dd>
        <dt>Time out</dt>
        <dd>{fmtWhen(item.startAt)}</dd>
        <dt>Time back</dt>
        <dd>{ongoing ? '—' : `${fmtWhen(item.endAt)} (${fmtDuration(item.startAt, item.endAt)})`}</dd>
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
          <button className="btn btn--primary" onClick={() => setLoggingOut(true)}>
            <LogOut size={15} /> Team is back – log out
          </button>
        </div>
      )}

      {loggingOut && (
        <LogOutForm
          item={item}
          onLogOut={async (endAt, remarks) => {
            await onLogOut(endAt, remarks)
            setLoggingOut(false)
            setMsg('out')
          }}
          onCancel={() => setLoggingOut(false)}
        />
      )}

      {!ongoing && (
        <nav className="segmented" aria-label="Report to copy">
          <button className={msg === 'in' ? 'is-active' : ''} onClick={() => setMsg('in')}>Log-in report</button>
          <button className={msg === 'out' ? 'is-active' : ''} onClick={() => setMsg('out')}>Log-out report</button>
        </nav>
      )}
      {msg === 'in' || ongoing ? (
        <MessageBox title="Log-in report for the group chat" text={loginMessage(item, station)} />
      ) : (
        <MessageBox title="Log-out report for the group chat" text={logoutMessage(item, station)} />
      )}

      <p className="detail__foot">Logged by {item.loggedBy}</p>
    </aside>
  )
}
