import { useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useEscapeKey } from '../../../utils/useEscapeKey.js'
import { useModalFocus } from '../../../utils/useModalFocus.js'
import {
  ACCOUNT_DEPARTMENTS,
  accountName,
  buildUsernameSet,
  departmentInfo,
  generateTempPassword,
  RANKS_BY_HIERARCHY,
  suggestUsername,
  validateAccountForm,
} from '../utils/accounts.js'

const NO_ERRORS = {}

// Centered modal for creating a new station account or editing an existing one.
export default function AccountFormModal({ account = null, accounts, onSave, onClose }) {
  const isEdit = Boolean(account)
  const [form, setForm] = useState(() => ({
    rank: account?.rank ?? '',
    firstName: account?.firstName ?? '',
    lastName: account?.lastName ?? '',
    department: account?.department ?? '',
    username: account?.username ?? '',
    password: isEdit ? '' : generateTempPassword(),
    email: account?.email ?? '',
    mobile: account?.mobile ?? '',
  }))
  const [touchedUsername, setTouchedUsername] = useState(isEdit)
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState('')

  useEscapeKey(saving ? null : onClose)
  const dialogRef = useModalFocus()

  // Build O(1) username lookup Set once instead of scanning accounts on every keystroke.
  const usernameSet = useMemo(
    () => buildUsernameSet(accounts, account?.id ?? null),
    [accounts, account?.id],
  )

  const errors = tried
    ? validateAccountForm(form, { usernameSet, editingId: account?.id ?? null })
    : NO_ERRORS
  const err = (key) => errors[key]
  const dept = departmentInfo(form.department)

  function updateField(key, value) {
    setFailed('')
    setForm((cur) => {
      const next = { ...cur, [key]: value }
      if (!touchedUsername && (key === 'firstName' || key === 'lastName')) {
        next.username = suggestUsername(next.firstName, next.lastName, usernameSet)
      }
      return next
    })
  }

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    const checked = validateAccountForm(form, { usernameSet, editingId: account?.id ?? null })
    if (Object.values(checked).some(Boolean)) return
    setSaving(true)
    setFailed('')
    try {
      await onSave(form)
    } catch (err) {
      setFailed(err instanceof Error && err.message ? err.message : "Couldn't save account.")
      setSaving(false)
    }
  }

  return (
    <div className="modal" onMouseDown={() => !saving && onClose()}>
      <form
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-form-title"
      >
        <header className="modal__head">
          <div>
            <h2 id="account-form-title">{isEdit ? 'Edit account info' : 'Create new account'}</h2>
            <p>
              {isEdit
                ? `Update details for ${accountName(account)}.`
                : 'Register a new officer and issue their login credentials.'}
            </p>
          </div>
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose} disabled={saving} aria-label="Close">
            <X size={15} /> Close
          </button>
        </header>

        <div className="form">
          <section className="acctstep">
            <h3 className="acctstep__title">
              <span>1</span> Who is this account for?
            </h3>
            <div className="form__row">
              <label className="form__narrow">
                Rank
                <select value={form.rank} onChange={(e) => updateField('rank', e.target.value)}>
                  <option value="">None</option>
                  {RANKS_BY_HIERARCHY.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>
              <label className={err('firstName') ? 'is-invalid' : ''}>
                First name
                <input
                  value={form.firstName}
                  onChange={(e) => updateField('firstName', e.target.value)}
                  placeholder="e.g. Maria"
                  autoFocus
                />
                {err('firstName') && <em>{errors.firstName}</em>}
              </label>
              <label className={err('lastName') ? 'is-invalid' : ''}>
                Last name
                <input
                  value={form.lastName}
                  onChange={(e) => updateField('lastName', e.target.value)}
                  placeholder="e.g. Santos"
                />
                {err('lastName') && <em>{errors.lastName}</em>}
              </label>
            </div>

            <label className={err('department') ? 'is-invalid' : ''}>
              Department
              <select
                value={form.department}
                disabled={Boolean(account?.isSelf) || saving}
                onChange={(e) => updateField('department', e.target.value)}
              >
                <option value="">Choose a department…</option>
                {ACCOUNT_DEPARTMENTS.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
              {err('department') ? (
                <em>{errors.department}</em>
              ) : account?.isSelf ? (
                <small>Your own department and role are locked here so you don't lose Admin access.</small>
              ) : (
                <small>
                  {dept
                    ? `Role automatically set to: ${dept.role} (${dept.scope})`
                    : 'Role is set automatically based on department.'}
                </small>
              )}
            </label>
          </section>

          <section className="acctstep">
            <h3 className="acctstep__title">
              <span>2</span> Login details
            </h3>
            <label className={err('username') ? 'is-invalid' : ''}>
              Username
              <input
                value={form.username}
                onChange={(e) => {
                  setTouchedUsername(true)
                  updateField('username', e.target.value)
                }}
                placeholder="Auto-filled from name, e.g. m.santos"
                autoComplete="off"
              />
              {err('username') ? (
                <em>{errors.username}</em>
              ) : (
                <small>What they will type on the sign-in screen (at least 3 letters/numbers).</small>
              )}
            </label>

            {!isEdit && (
              <label className={err('password') ? 'is-invalid' : ''}>
                Temporary password
                <div className="acctform__group">
                  <input
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={saving}
                    onClick={() => updateField('password', generateTempPassword())}
                  >
                    New password
                  </button>
                </div>
                {err('password') ? (
                  <em>{errors.password}</em>
                ) : (
                  <small>Already generated for you (10+ characters). You'll get a copyable Login Slip next.</small>
                )}
              </label>
            )}

            <div className="form__row">
              <label className={err('email') ? 'is-invalid' : ''}>
                Email
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  placeholder="name@pulis.local"
                  autoComplete="email"
                />
                {err('email') && <em>{errors.email}</em>}
              </label>
              <label className={err('mobile') ? 'is-invalid' : ''}>
                Phone
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  placeholder="09XX XXX XXXX"
                  autoComplete="tel"
                />
                {err('mobile') && <em>{errors.mobile}</em>}
              </label>
            </div>
          </section>
        </div>

        {failed && <p className="form__error modal__failed" role="alert">{failed}</p>}
        <footer className="modal__foot">
          <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? (isEdit ? 'Saving…' : 'Creating…') : isEdit ? 'Save changes' : 'Create account'}
          </button>
        </footer>
      </form>
    </div>
  )
}
