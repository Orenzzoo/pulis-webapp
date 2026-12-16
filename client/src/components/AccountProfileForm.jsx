import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { useSession } from '../session/useSession.js'
import { PNP_RANKS } from '../utils/account.js'
import AccountField from './AccountField.jsx'

export default function AccountProfileForm({ account, onSave, onClose, workspace }) {
  const [form, setForm] = useState({
    rank: account.rank,
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    mobile: account.mobile,
  })
  const [tried, setTried] = useState(false)
  const { isLiveAuth } = useSession()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  // Saving can fail on the server (connection, permissions); keep the form open and say why.
  const [failed, setFailed] = useState('')
  const [emailMismatch, setEmailMismatch] = useState(false)

  const set = (key) => (event) => {
    const { value, validity } = event.target
    setSaved(false)
    setFailed('')
    if (key === 'email') setEmailMismatch(validity.typeMismatch)
    setForm((current) => ({ ...current, [key]: value }))
  }

  // Checked as saved: surrounding spaces are trimmed off before saving.
  const email = form.email.trim()
  const mobile = form.mobile.trim()
  const errors = {
    firstName: !form.firstName.trim() && 'Enter a first name.',
    lastName: !form.lastName.trim() && 'Enter a last name.',
    email: email && (emailMismatch || !/^\S+@\S+\.\S+$/.test(email)) && 'Enter an email address in the form name@example.com.',
    mobile: mobile && !/^(\+63|0)9\d{9}$/.test(mobile.replace(/[\s-]/g, '')) && 'Use 09XXXXXXXXX or +639XXXXXXXXX.',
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
    setSaving(true)
    setSaved(false)
    setFailed('')
    try {
      await onSave({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      })
      setSaved(true)
    } catch (error) {
      setFailed(error instanceof Error && error.message ? error.message : "Couldn't save your changes.")
    } finally {
      setSaving(false)
    }
  }

  function field(key, label, props) {
    return <AccountField name={key} value={form[key]} onChange={set(key)} label={label} error={tried && errors[key]} {...props} />
  }

  const names = (
    <div className="form__row account-profile__names">
      <label className="account-profile__rank">
        Rank
        <select value={form.rank} onChange={set('rank')}>
          <option value="">None</option>
          {PNP_RANKS.map((rank) => <option key={rank}>{rank}</option>)}
        </select>
      </label>
      {field('firstName', 'First name', { autoComplete: 'given-name', 'aria-required': true })}
      {field('lastName', 'Last name', { autoComplete: 'family-name', 'aria-required': true })}
    </div>
  )
  // The username is the sign-in name and stays locked to the account (profiles RLS, 009): only an
  // Admin changes it. Read-only, not disabled, so it can still be focused, read and copied.
  const username = <AccountField name="username" value={account.username} label="Username" readOnly
    hint="Only an Admin can change your username." />
  const contact = (
    <div className="form__row">
      {field('email', 'Email', { type: 'email', autoComplete: 'email', optional: true })}
      {field('mobile', 'Mobile', { autoComplete: 'tel', inputMode: 'tel', placeholder: '09XX XXX XXXX', optional: true })}
    </div>
  )
  const accessHint = 'Department and role are set by the system administrator.'

  return (
    <form className="account-profile" onSubmit={submit} noValidate>
      <div className="form">
        {workspace ? (
          <>
            <fieldset className="account-group">
              <legend>Identity</legend>
              {names}
              {username}
            </fieldset>
            <fieldset className="account-group">
              <legend>Contact</legend>
              {contact}
            </fieldset>
            <section className="account-group account-access" aria-label="Access">
              <h3>Access</h3>
              <dl>
                <div><dt>Department</dt><dd>{account.department}</dd></div>
                <div><dt>Role</dt><dd>{account.role}</dd></div>
              </dl>
              <p className="form__note">{accessHint}</p>
            </section>
            {!isLiveAuth && <p className="form__note">Demo profile edits last until you reload this tab.</p>}
          </>
        ) : <>{names}{username}{contact}<p className="form__note">{accessHint}</p></>}
        {tried && invalid && <p className="form__error" role="alert">Check the highlighted field{Object.values(errors).filter(Boolean).length > 1 ? 's' : ''}.</p>}
        {failed && <p className="form__error" role="alert">{failed}</p>}
        {saved && !workspace && (
          <p className="form__success" role="status">
            <CheckCircle2 size={16} aria-hidden="true" /> Account updated.
          </p>
        )}
      </div>
      <footer className="modal__foot">
        {workspace && <div className="account-save-status" role="status">{saved && (isLiveAuth ? 'Profile updated.' : 'Demo profile updated.')}</div>}
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Close</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </footer>
    </form>
  )
}
