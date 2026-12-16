import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { isSupabaseEnabled } from '../../../lib/supabase.js'
import { initials } from '../../../utils/account.js'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import { loadLiveAccountHistory } from '../store/liveAccountsApi.js'
import { accountName, departmentScope, generateTempPassword, MIN_TEMP_PASSWORD } from '../utils/accounts.js'

// Centered profile modal opened when clicking View on an account row.
export default function AccountDetailModal({ account, onEdit, onResetPassword, onToggleStatus, onClose }) {
  const [sub, setSub] = useState(null) // null | 'reset' | 'disable'
  const [tempPass, setTempPass] = useState(() => generateTempPassword())
  const [resetErr, setResetErr] = useState('')
  const [actionErr, setActionErr] = useState('')
  const [busy, setBusy] = useState('') // '' | 'reset' | 'toggle'
  const [liveHistory, setLiveHistory] = useState({ key: null, items: null, error: '' })
  const active = account.status === 'active'
  const fullName = accountName(account)
  const historyKey =
    isSupabaseEnabled && account?.id
      ? [
          account.id,
          account.status,
          account.mustReset,
          account.username,
          account.department,
          account.rank,
          account.firstName,
          account.lastName,
          account.email,
          account.mobile,
        ].join('|')
      : null

  const accountRef = useRef(account)
  useEffect(() => {
    accountRef.current = account
  }, [account])

  useEffect(() => {
    if (!historyKey) return undefined
    let alive = true
    const current = accountRef.current
    loadLiveAccountHistory(current.id, current)
      .then((items) => {
        if (alive) setLiveHistory({ key: historyKey, items, error: '' })
      })
      .catch((err) => {
        if (alive) {
          setLiveHistory({
            key: historyKey,
            items: null,
            error: err instanceof Error && err.message ? err.message : "Couldn't load full history.",
          })
        }
      })
    return () => {
      alive = false
    }
  }, [historyKey])

  const historyReady = !historyKey || liveHistory.key === historyKey
  const historyLoading = Boolean(historyKey && !historyReady)
  const historyError = historyKey && historyReady ? liveHistory.error : ''
  const history =
    historyKey && historyReady && Array.isArray(liveHistory.items)
      ? liveHistory.items
      : (account.history ?? [])

  useEscapeKey(busy ? null : onClose)
  const dialogRef = useModalFocus()

  function startReset() {
    setTempPass(generateTempPassword())
    setResetErr('')
    setActionErr('')
    setSub('reset')
  }

  async function confirmReset() {
    if (busy) return
    const trimmed = tempPass.trim()
    if (trimmed.length < MIN_TEMP_PASSWORD) {
      setResetErr(`Password must be at least ${MIN_TEMP_PASSWORD} characters.`)
      return
    }
    setBusy('reset')
    setResetErr('')
    try {
      await onResetPassword(account, trimmed)
    } catch (err) {
      setResetErr(err instanceof Error && err.message ? err.message : "Couldn't reset password.")
      setBusy('')
    }
  }

  async function handleToggle() {
    if (busy) return
    setBusy('toggle')
    setActionErr('')
    try {
      await onToggleStatus(account.id)
      setSub(null)
    } catch (err) {
      setActionErr(err instanceof Error && err.message ? err.message : "Couldn't update account status.")
    } finally {
      setBusy('')
    }
  }

  return (
    <div className="modal" onMouseDown={() => !busy && onClose()}>
      <div
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-detail-title"
      >
        <header className="modal__head">
          <div className="acctmodal__head-id">
            <span className={`avatar avatar--lg ${active ? '' : 'acctcell__avatar is-inactive'}`}>
              {initials(account)}
            </span>
            <div>
              <small>
                {account.id} · Username: {account.username}
              </small>
              <h2 id="account-detail-title">{fullName}</h2>
              <div className="acctmodal__badges">
                <span className={`status ${active ? 'status--active' : 'status--inactive'}`}>
                  {active ? 'Active' : 'Disabled'}
                </span>
                {active && account.mustReset && <span className="tag tag--warn">Using temporary password</span>}
                {account.isSelf && <span className="tag tag--info">Your account</span>}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={Boolean(busy)} aria-label="Close">
            <X size={15} /> Close
          </button>
        </header>

        <div className="acctmodal__body">
          <dl className="acctfacts">
            <div className="acctfacts__item">
              <dt>Username</dt>
              <dd className="acctfacts__mono">{account.username}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Personnel ID</dt>
              <dd>{account.personnelId || '—'}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Department</dt>
              <dd>{account.department}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Role</dt>
              <dd>{account.role}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>System access</dt>
              <dd>{departmentScope(account.department)}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Last sign-in</dt>
              <dd>{account.lastLogin}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Email</dt>
              <dd>{account.email || 'None'}</dd>
            </div>
            <div className="acctfacts__item">
              <dt>Phone</dt>
              <dd>{account.mobile || 'None'}</dd>
            </div>
          </dl>

          {sub === 'reset' && (
            <div className="release">
              <label>
                New temporary password
                <div className="acctform__group">
                  <input
                    value={tempPass}
                    onChange={(e) => {
                      setTempPass(e.target.value)
                      setResetErr('')
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={Boolean(busy)}
                    onClick={() => setTempPass(generateTempPassword())}
                  >
                    New password
                  </button>
                </div>
                <small>At least {MIN_TEMP_PASSWORD} characters. A copyable Login Slip will appear right after saving.</small>
              </label>
              {resetErr && <p className="form__error" role="alert">{resetErr}</p>}
              <div className="detail__actions">
                <button type="button" className="btn btn--ghost btn--sm" disabled={Boolean(busy)} onClick={() => setSub(null)}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" disabled={Boolean(busy)} onClick={confirmReset}>
                  {busy === 'reset' ? 'Resetting…' : 'Save & show Login Slip'}
                </button>
              </div>
            </div>
          )}

          {sub === 'disable' && (
            <div className="release">
              <p className="acctmodal__confirm-text">
                <strong>{fullName}</strong> will not be able to sign in anymore. Their past records stay safe, and you
                can turn their account back on anytime.
              </p>
              {actionErr && <p className="form__error" role="alert">{actionErr}</p>}
              <div className="detail__actions">
                <button type="button" className="btn btn--ghost btn--sm" disabled={Boolean(busy)} onClick={() => { setActionErr(''); setSub(null) }}>
                  Keep active
                </button>
                <button type="button" className="btn btn--danger btn--sm" disabled={Boolean(busy)} onClick={handleToggle}>
                  {busy === 'toggle' ? 'Disabling…' : 'Yes, disable account'}
                </button>
              </div>
            </div>
          )}

          {actionErr && !sub && <p className="form__error" role="alert">{actionErr}</p>}

          {account.isSelf && !sub && (
            <p className="form__note">
              This is your own signed-in Admin account, so it cannot be disabled or reset here. Use your profile menu to
              change your password.
            </p>
          )}

          <h3 className="detail__history-title">History</h3>
          {historyError && <p className="form__error" role="alert">{historyError}</p>}
          {historyLoading ? (
            <p className="form__note">Loading history…</p>
          ) : history.length === 0 ? (
            <p className="form__note">No activity recorded yet.</p>
          ) : (
            <ol className="accthistory">
              {[...history].reverse().map((h, i) => (
                <li key={h.id ?? i}>
                  <strong>{h.action}</strong>
                  <small>
                    {h.by} · {h.at}
                  </small>
                </li>
              ))}
            </ol>
          )}
        </div>

        {!sub && (
          <footer className="modal__foot acctmodal__foot">
            <div>
              {!account.isSelf &&
                (active ? (
                  <button
                    type="button"
                    className="btn btn--ghost btn--ghost-danger"
                    disabled={Boolean(busy)}
                    onClick={() => {
                      setActionErr('')
                      setSub('disable')
                    }}
                  >
                    Disable account
                  </button>
                ) : (
                  <button type="button" className="btn btn--primary" disabled={Boolean(busy)} onClick={handleToggle}>
                    {busy === 'toggle' ? 'Enabling…' : 'Turn account back on'}
                  </button>
                ))}
            </div>
            <div className="acctmodal__foot-group">
              <button type="button" className="btn btn--ghost" disabled={Boolean(busy)} onClick={() => onEdit(account)}>
                Edit info
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={startReset}
                disabled={!active || account.isSelf || Boolean(busy)}
              >
                Reset password
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}
