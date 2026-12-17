import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, Lock, LogOut, User } from 'lucide-react'
import { MIN_PASSWORD, newPasswordProblem } from '../session/password.js'
import { useSession } from '../session/useSession.js'
import { displayName } from '../utils/account.js'
import { withoutWorkspace } from '../utils/workspaceNavigation.js'
import logoLight from '../assets/pulis-logo-light.png'
import pnpSeal from '../assets/pnp-seal.png'
import './Login.css'

// The first-login form's wording for the shared rules in session/password.js.
const RESET_WORDING = {
  short: `New password must be at least ${MIN_PASSWORD} characters.`,
  same: 'Choose a new password different from your temporary password.',
  spaces: 'Password cannot start or end with spaces.',
}

function ForcePasswordResetForm({ account, currentTempPassword, onComplete, onSignOut }) {
  const [nextPassword, setNextPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNext, setShowNext] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleReset(e) {
    e.preventDefault()
    if (submitting) return
    const problem = newPasswordProblem(nextPassword, currentTempPassword?.trim() ?? '')
    if (problem) {
      setError(RESET_WORDING[problem])
      return
    }
    if (nextPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await onComplete(nextPassword)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Unable to update your password.')
      setSubmitting(false)
    }
  }

  return (
    <form className="login__card" onSubmit={handleReset}>
      <div className="login__intro">
        <span className="login__badge">
          <KeyRound size={14} aria-hidden="true" /> First-login password change
        </span>
        <h1>Set your new password</h1>
        <p>
          Signed in as <strong>{displayName(account)}</strong> ({account.username}). Replace your temporary password
          before continuing.
        </p>
      </div>

      {error && (
        <p className="login__error" role="alert">
          {error}
        </p>
      )}

      <label className="login__field">
        <span>New password</span>
        <div className="login__input">
          <Lock size={17} />
          <input
            type={showNext ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder={`At least ${MIN_PASSWORD} characters`}
            value={nextPassword}
            onChange={(e) => {
              setNextPassword(e.target.value)
              setError('')
            }}
            autoFocus
          />
          <button
            type="button"
            className="login__reveal"
            onClick={() => setShowNext((v) => !v)}
            aria-label={showNext ? 'Hide new password' : 'Show new password'}
          >
            {showNext ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </label>

      <label className="login__field">
        <span>Confirm new password</span>
        <div className="login__input">
          <Lock size={17} />
          <input
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              setError('')
            }}
          />
          <button
            type="button"
            className="login__reveal"
            onClick={() => setShowConfirm((v) => !v)}
            aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
          >
            {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
      </label>

      <button className="login__btn" type="submit" disabled={submitting}>
        {submitting ? 'Saving password…' : 'Save new password & continue'}
      </button>

      <button type="button" className="login__signout" disabled={submitting} onClick={onSignOut}>
        <LogOut size={14} aria-hidden="true" /> Sign out and use another account
      </button>
    </form>
  )
}

// The station photo carries the identity: seal and agency on top, the PULIS logo below. The photo
// is always dark under its overlay, so the white-lettered logo is used in every appearance.
function StationPanel() {
  return (
    <section className="login__station" aria-label="San Jose del Monte City Police Station">
      <div className="login__agency">
        <img src={pnpSeal} alt="" />
        <p>Philippine National Police<span>San Jose del Monte City Police Station</span></p>
      </div>
      <div className="login__identity">
        <img className="login__logo" src={logoLight} alt="PULIS – Police Unified Local Information System" />
        <span className="login__rule" aria-hidden="true" />
        <p>Documents, requests, schedules and reports for every department of the station, in one place.</p>
      </div>
    </section>
  )
}

// Concept B is the only sign-in. A legacy `?layout=workspace` sign-in link loads it without
// `layout` (other parameters and the hash kept), and signing in always opens the role's Concept B home.
export default function Login() {
  const navigate = useNavigate()
  const legacy = withoutWorkspace(useLocation())
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [tempPassword, setTempPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { account, loading, signIn, signOut, completePasswordReset, isLiveAuth } = useSession()

  if (loading) {
    return (
      <main className="login" aria-busy="true">
        <StationPanel />
        <section className="login__panel" />
      </main>
    )
  }

  if (account && !account.mustReset) {
    return <Navigate to={account.home} replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setError('')
    setSubmitting(true)
    try {
      const user = await signIn(username, password)
      if (user.mustReset) {
        setTempPassword(password)
        setPassword('')
      } else {
        navigate(user.home)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCompleteReset(newPassword) {
    const updated = await completePasswordReset(newPassword)
    setTempPassword('')
    navigate(updated.home, { replace: true })
  }

  async function handleSignOut() {
    setTempPassword('')
    setPassword('')
    setError('')
    await signOut()
  }

  if (legacy) return <Navigate to={legacy} replace />

  return (
    <main className="login">
      <StationPanel />

      <section className="login__panel">
        <div className="login__form">
          {account?.mustReset ? (
            <ForcePasswordResetForm
              account={account}
              currentTempPassword={tempPassword}
              onComplete={handleCompleteReset}
              onSignOut={handleSignOut}
            />
          ) : (
            <form className="login__card" onSubmit={handleSubmit}>
              <div className="login__intro">
                <h1>Sign in</h1>
                <p>Use the account issued by your system administrator.</p>
              </div>

              {error && (
                <p className="login__error" role="alert">
                  {error}
                </p>
              )}

              <label className="login__field">
                <span>Username</span>
                <div className="login__input">
                  <User size={17} />
                  <input
                    autoComplete="username"
                    placeholder="e.g. ops.staff"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>
              </label>

              <label className="login__field">
                <span>Password</span>
                <div className="login__input">
                  <Lock size={17} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="login__reveal"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              <button className="login__btn" type="submit" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign in'}
              </button>

              <p className="login__help">Forgot your password? Ask the Admin department to reset it.</p>
              {!isLiveAuth && (
                <p className="login__demo">
                  Mock mode (no <code>client/.env</code>): leave it blank for Admin, or type <code>ops.staff</code>,{' '}
                  <code>pcr.staff</code>, <code>logistics.staff</code>, <code>clearance.staff</code>, <code>toc.staff</code>,{' '}
                  <code>inves.staff</code>, <code>hrau.staff</code>, <code>wcpd.staff</code> or <code>chief</code>.
                </p>
              )}
            </form>
          )}
        </div>

        <p className="login__footer">PNP San Jose del Monte City Police Station · Authorized personnel only</p>
      </section>
    </main>
  )
}
