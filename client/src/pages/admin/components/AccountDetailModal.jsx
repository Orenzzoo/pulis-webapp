import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { initials } from '../../../utils/account.js'
import { accountName, departmentScope, generateTempPassword, MIN_TEMP_PASSWORD } from '../utils/accounts.js'

// Centered profile modal opened when clicking View on an account row.
export default function AccountDetailModal({ account, onEdit, onResetPassword, onToggleStatus, onClose }) {
  const [sub, setSub] = useState(null) // null | 'reset' | 'disable'
  const [tempPass, setTempPass] = useState(() => generateTempPassword())
  const [resetErr, setResetErr] = useState('')
  const active = account.status === 'active'
  const fullName = accountName(account)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  function startReset() {
    setTempPass(generateTempPassword())
    setResetErr('')
    setSub('reset')
  }

  function confirmReset() {
    const trimmed = tempPass.trim()
    if (trimmed.length < MIN_TEMP_PASSWORD) {
      setResetErr(`Password must be at least ${MIN_TEMP_PASSWORD} characters.`)
      return
    }
    onResetPassword(account, trimmed)
  }

  function confirmDisable() {
    onToggleStatus(account.id)
    setSub(null)
  }

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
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
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">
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
                    onClick={() => setTempPass(generateTempPassword())}
                  >
                    New password
                  </button>
                </div>
                <small>At least {MIN_TEMP_PASSWORD} characters. A copyable Login Slip will appear right after saving.</small>
              </label>
              {resetErr && <p className="form__error">{resetErr}</p>}
              <div className="detail__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSub(null)}>
                  Cancel
                </button>
                <button type="button" className="btn btn--primary btn--sm" onClick={confirmReset}>
                  Save &amp; show Login Slip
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
              <div className="detail__actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setSub(null)}>
                  Keep active
                </button>
                <button type="button" className="btn btn--danger btn--sm" onClick={confirmDisable}>
                  Yes, disable account
                </button>
              </div>
            </div>
          )}

          {account.isSelf && !sub && (
            <p className="form__note">This is your own signed-in Admin account, so it cannot be disabled here.</p>
          )}

          <h3 className="detail__history-title">History</h3>
          <ol className="accthistory">
            {[...account.history].reverse().map((h, i) => (
              <li key={i}>
                <strong>{h.action}</strong>
                <small>
                  {h.by} · {h.at}
                </small>
              </li>
            ))}
          </ol>
        </div>

        {!sub && (
          <footer className="modal__foot acctmodal__foot">
            <div>
              {!account.isSelf &&
                (active ? (
                  <button type="button" className="btn btn--ghost btn--ghost-danger" onClick={() => setSub('disable')}>
                    Disable account
                  </button>
                ) : (
                  <button type="button" className="btn btn--primary" onClick={() => onToggleStatus(account.id)}>
                    Turn account back on
                  </button>
                ))}
            </div>
            <div className="acctmodal__foot-group">
              <button type="button" className="btn btn--ghost" onClick={() => onEdit(account)}>
                Edit info
              </button>
              <button type="button" className="btn btn--primary" onClick={startReset} disabled={!active}>
                Reset password
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}
