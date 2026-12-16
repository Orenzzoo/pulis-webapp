import { useState } from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { MIN_PASSWORD, validatePasswordChange } from '../session/password.js'
import { initials, PNP_RANKS } from '../utils/account.js'
import { useEscapeKey } from '../utils/useEscapeKey.js'
import { useModalFocus } from '../utils/useModalFocus.js'
import AppearanceSettings from './AppearanceSettings.jsx'

function ProfileForm({ account, onSave, onClose }) {
  const [form, setForm] = useState({
    rank: account.rank,
    firstName: account.firstName,
    lastName: account.lastName,
    email: account.email,
    mobile: account.mobile,
  })
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState('')

  const set = (key) => (e) => {
    setSaved(false)
    setFailed('')
    setForm((f) => ({ ...f, [key]: e.target.value }))
  }

  const email = form.email.trim()
  const mobile = form.mobile.trim()
  const errors = {
    firstName: !form.firstName.trim() && 'Required',
    lastName: !form.lastName.trim() && 'Required',
    email: email && !/^\S+@\S+\.\S+$/.test(email) && 'Enter a valid email',
    mobile: mobile && !/^(\+63|0)9\d{9}$/.test(mobile.replace(/[\s-]/g, '')) && 'Use 09XXXXXXXXX or +639XXXXXXXXX',
  }
  const valid = !Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    if (!valid) return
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

  return (
    <form onSubmit={submit} noValidate>
      <div className="form">
        <div className="form__row">
          <label className="form__narrow">
            Rank
            <select value={form.rank} onChange={set('rank')}>
              <option value="">None</option>
              {PNP_RANKS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className={err('firstName') ? 'is-invalid' : ''}>
            First name
            <input value={form.firstName} onChange={set('firstName')} autoComplete="given-name" />
            {err('firstName') && <em>{errors.firstName}</em>}
          </label>
          <label className={err('lastName') ? 'is-invalid' : ''}>
            Last name
            <input value={form.lastName} onChange={set('lastName')} autoComplete="family-name" />
            {err('lastName') && <em>{errors.lastName}</em>}
          </label>
        </div>
        <label>
          Username
          <input value={account.username} disabled readOnly />
          <small>Only an Admin can change your username.</small>
        </label>
        <div className="form__row">
          <label className={err('email') ? 'is-invalid' : ''}>
            <span>Email <span className="form__opt">(optional)</span></span>
            <input type="email" value={form.email} onChange={set('email')} autoComplete="email" />
            {err('email') && <em>{errors.email}</em>}
          </label>
          <label className={err('mobile') ? 'is-invalid' : ''}>
            <span>Mobile <span className="form__opt">(optional)</span></span>
            <input value={form.mobile} onChange={set('mobile')} placeholder="09XX XXX XXXX" autoComplete="tel" />
            {err('mobile') && <em>{errors.mobile}</em>}
          </label>
        </div>
        <p className="form__note">
          Department and role are set by the system administrator.
        </p>
        {failed && <p className="form__error" role="alert">{failed}</p>}
        {saved && (
          <p className="form__success">
            <CheckCircle2 size={16} /> Account updated.
          </p>
        )}
      </div>
      <footer className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Close</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
      </footer>
    </form>
  )
}

function PasswordForm({ onChangePassword, onClose }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [tried, setTried] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState('')

  const set = (key) => (e) => {
    setSaved(false)
    setFailed('')
    setForm((f) => ({ ...f, [key]: e.target.value }))
  }

  const errors = validatePasswordChange(form)
  const valid = !Object.values(errors).some(Boolean)
  const err = (key) => tried && errors[key]

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setTried(true)
    if (!valid) return
    setSaving(true)
    setSaved(false)
    setFailed('')
    try {
      await onChangePassword(form.current, form.next)
      setForm({ current: '', next: '', confirm: '' })
      setTried(false)
      setSaved(true)
    } catch (error) {
      setFailed(error instanceof Error && error.message ? error.message : "Couldn't update your password.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="form">
        <label className={err('current') ? 'is-invalid' : ''}>
          Current password
          <input type="password" value={form.current} onChange={set('current')} autoComplete="current-password" />
          {err('current') && <em>{errors.current}</em>}
        </label>
        <label className={err('next') ? 'is-invalid' : ''}>
          New password
          <input type="password" value={form.next} onChange={set('next')} autoComplete="new-password" />
          {err('next') ? <em>{errors.next}</em> : <small>At least {MIN_PASSWORD} characters.</small>}
        </label>
        <label className={err('confirm') ? 'is-invalid' : ''}>
          Confirm new password
          <input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
          {err('confirm') && <em>{errors.confirm}</em>}
        </label>
        {failed && <p className="form__error" role="alert">{failed}</p>}
        {saved && (
          <p className="form__success">
            <CheckCircle2 size={16} /> Password changed.
          </p>
        )}
      </div>
      <footer className="modal__foot">
        <button type="button" className="btn btn--ghost" onClick={onClose} disabled={saving}>Close</button>
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Updating…' : 'Update password'}
        </button>
      </footer>
    </form>
  )
}

export default function AccountModal({ account, initialTab = 'profile', onSave, onChangePassword, onClose }) {
  const [tab, setTab] = useState(initialTab)
  useEscapeKey(onClose)
  const dialogRef = useModalFocus()

  return (
    <div className="modal" onMouseDown={onClose}>
      <div
        ref={dialogRef}
        className="modal__card"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
      >
        <header className="modal__head">
          <div className="account__head">
            <span className="avatar avatar--lg">{initials(account)}</span>
            <div>
              <h2 id="account-title">Account settings</h2>
              <p>{account.department} · {account.role}</p>
            </div>
          </div>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </header>

        <div className="account__tabs">
          <nav className="segmented" aria-label="Account sections">
            <button type="button" className={tab === 'profile' ? 'is-active' : ''} onClick={() => setTab('profile')}>
              Profile
            </button>
            <button type="button" className={tab === 'password' ? 'is-active' : ''} onClick={() => setTab('password')}>
              Password
            </button>
            <button type="button" className={tab === 'appearance' ? 'is-active' : ''} onClick={() => setTab('appearance')}>
              Appearance
            </button>
          </nav>
        </div>

        {tab === 'profile' && <ProfileForm account={account} onSave={onSave} onClose={onClose} />}
        {tab === 'password' && <PasswordForm onChangePassword={onChangePassword} onClose={onClose} />}
        {tab === 'appearance' && <AppearanceSettings onClose={onClose} />}
      </div>
    </div>
  )
}
