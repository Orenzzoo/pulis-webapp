import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import AccountField from './AccountField.jsx'
import { MIN_PASSWORD, newPasswordProblem, validatePasswordChange } from '../session/password.js'
import { useSession } from '../session/useSession.js'
import { changePasswordOnce, passwordLockKey, passwordSavedText } from '../utils/passwordChange.js'
import { usePendingAction } from '../utils/usePendingAction.js'

const empty = { current: '', next: '', confirm: '' }
const NEXT_WORDING = {
  short: `Use at least ${MIN_PASSWORD} characters.`,
  same: 'Choose a password that differs from your current password.',
  spaces: 'Password cannot start or end with spaces.',
}

// `onChangePassword(current, next)` is the session's changePassword: Supabase Auth when it's
// configured (checks the current password, then updates it), the mock otherwise. It throws with a
// message to show when the change doesn't go through. A running change stays locked if the dialog
// closes or switches tabs (utils/passwordChange.js), and a reopened form says so.
export default function AccountPasswordForm({ onChangePassword, onClose, workspace }) {
  const { account, isLiveAuth } = useSession()
  const lockKey = passwordLockKey(account)
  const { busy, error: failed, clearError } = usePendingAction(lockKey)
  const saving = Boolean(busy)
  const [form, setForm] = useState(empty)
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const [revealed, setRevealed] = useState(false)

  // The rules come from session/password.js (shared with the session); the wording is this form's.
  const check = validatePasswordChange(form)
  const errors = {
    current: check.current && 'Enter your current password.',
    next: check.next && NEXT_WORDING[newPasswordProblem(form.next, form.current)],
    confirm: check.confirm && 'Enter the same new password in both fields.',
  }
  const invalid = Object.keys(errors).find((key) => errors[key])

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setTried(true)
    if (invalid) {
      event.currentTarget.elements.namedItem(invalid)?.focus()
      return
    }
    setSaved(false)
    // A failure keeps the fields and shows the provider's message (kept for a reopened form too).
    const result = await changePasswordOnce(lockKey, onChangePassword, form.current, form.next)
    if (!result.ok) return
    setForm(empty)
    setRevealed(false)
    setTried(false)
    setSaved(true)
  }

  function field(key, label, hint) {
    return (
      <AccountField name={key} label={label} value={form[key]} type={revealed ? 'text' : 'password'} aria-required="true"
        autoComplete={workspace ? 'off' : key === 'current' ? 'current-password' : 'new-password'}
        error={tried && errors[key]} hint={hint}
        onChange={(event) => {
          setSaved(false)
          clearError()
          const { value } = event.target
          setForm((current) => ({ ...current, [key]: value }))
        }} />
    )
  }

  const nextHint = `At least ${MIN_PASSWORD} characters.`
  const fields = <>{field('current', 'Current password')}{field('next', 'New password', nextHint)}{field('confirm', 'Confirm new password')}</>

  return (
    <form className="account-password" onSubmit={submit} noValidate>
      <div className="form">
        {workspace ? (
          <>
            {!isLiveAuth && <p className="account-password__demo">Use fictional values to try this form. Password changes are simulated.</p>}
            <fieldset className="account-group">
              <legend>Change password</legend>
              {fields}
              <label className="account-password__show"><input type="checkbox" checked={revealed} onChange={(event) => setRevealed(event.target.checked)} /> Show passwords</label>
            </fieldset>
          </>
        ) : fields}
        {tried && invalid && <p className="form__error" role="alert">Check the highlighted password fields.</p>}
        {failed && <p className="form__error" role="alert">{failed}</p>}
        {saved && !workspace && (
          <p className="form__success" role="status">
            <CheckCircle2 size={16} aria-hidden="true" /> {passwordSavedText(isLiveAuth)}
          </p>
        )}
      </div>
      <footer className="modal__foot">
        {workspace && <div className="account-save-status" role="status">{saved && passwordSavedText(isLiveAuth)}</div>}
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Close</button>
        <button type="submit" className="btn btn--primary" disabled={saving} aria-busy={saving}>{saving ? 'Updating…' : 'Update password'}</button>
      </footer>
    </form>
  )
}
