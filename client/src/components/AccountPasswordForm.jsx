import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import AccountField from './AccountField.jsx'

const MIN_PASSWORD = 10
const empty = { current: '', next: '', confirm: '' }

export default function AccountPasswordForm({ onClose, workspace }) {
  const [form, setForm] = useState(empty)
  const [tried, setTried] = useState(false)
  const [saved, setSaved] = useState(false)
  const [revealed, setRevealed] = useState(false)

  const errors = {
    current: !form.current && 'Enter your current password.',
    next: (form.next.length < MIN_PASSWORD && `Use at least ${MIN_PASSWORD} characters.`) ||
      (form.next === form.current && 'Choose a password that differs from your current password.'),
    confirm: form.confirm !== form.next && 'Enter the same new password in both fields.',
  }
  const invalid = Object.keys(errors).find((key) => errors[key])

  function submit(event) {
    event.preventDefault()
    setTried(true)
    if (invalid) {
      event.currentTarget.elements.namedItem(invalid)?.focus()
      return
    }
    // The demo checks field input without storing credentials.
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
          const { value } = event.target
          setForm((current) => ({ ...current, [key]: value }))
        }} />
    )
  }

  const nextHint = `At least ${MIN_PASSWORD} characters.`
  const fields = <>{field('current', 'Current password')}{field('next', 'New password', nextHint)}{field('confirm', 'Confirm new password')}</>

  return (
    <form className="account-password" onSubmit={submit}>
      <div className="form">
        {workspace ? (
          <>
            <p className="account-password__demo">Use fictional values to try this form. Password changes are simulated.</p>
            <fieldset className="account-group">
              <legend>Change password</legend>
              {fields}
              <label className="account-password__show"><input type="checkbox" checked={revealed} onChange={(event) => setRevealed(event.target.checked)} /> Show passwords</label>
            </fieldset>
          </>
        ) : fields}
        {tried && invalid && <p className="form__error" role="alert">Check the highlighted password fields.</p>}
        {saved && !workspace && (
          <p className="form__success" role="status">
            <CheckCircle2 size={16} aria-hidden="true" /> Password changed.
          </p>
        )}
      </div>
      <footer className="modal__foot">
        {workspace && <div className="account-save-status" role="status">{saved && 'Demo password check passed. Sign-in stays the same.'}</div>}
        <button type="button" className="btn btn--ghost" onClick={onClose}>Close</button>
        <button type="submit" className="btn btn--primary">Update password</button>
      </footer>
    </form>
  )
}
