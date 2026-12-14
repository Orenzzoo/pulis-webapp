import WorkspaceLogin from './WorkspaceLogin.jsx'
import WorkspaceViewLink from '../components/WorkspaceViewLink.jsx'
import { usesWorkspace, workspaceDestination, workspaceEligible } from '../utils/workspaceNavigation.js'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, Lock, LogOut, User } from 'lucide-react'
import { useSession } from '../session/useSession.js'
import { useTheme } from '../theme/useTheme.js'
import { displayName } from '../utils/account.js'
import logo from '../assets/pulis-logo.png'
import logoLight from '../assets/pulis-logo-light.png'
import './Login.css'

const MIN_PASSWORD = 10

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
    const trimmed = nextPassword.trim()
    if (trimmed.length < MIN_PASSWORD) {
      setError(`New password must be at least ${MIN_PASSWORD} characters.`)
      return
    }
    if (currentTempPassword && trimmed === currentTempPassword.trim()) {
      setError('Choose a new password different from your temporary password.')
      return
    }
    if (nextPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await onComplete(trimmed)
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

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const { dark } = useTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [tempPassword, setTempPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { account, signIn, signOut, completePasswordReset, isLiveAuth, demoAccounts, demoRoleFor } = useSession()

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
        navigate(workspaceDestination(user.home, workspace && workspaceEligible(user.role)))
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
    navigate(workspaceDestination(updated.home, workspace && workspaceEligible(updated.role)), { replace: true })
  }

  async function handleSignOut() {
    setTempPassword('')
    setPassword('')
    setError('')
    await signOut()
  }

  if (workspace && !account?.mustReset) {
    return <WorkspaceLogin username={username} setUsername={setUsername} password={password} setPassword={setPassword}
      demoAccounts={demoAccounts ?? []} demoRole={demoRoleFor?.(username)} isLiveAuth={isLiveAuth}
      submitting={submitting} error={error} onSubmit={handleSubmit} />
  }

  return (
    <main className="login">
      <div className="login__overlay" />

      <section className="login__panel">
        {/* Dark lettering in the light theme, white lettering in the dark theme. */}
        <WorkspaceViewLink toWorkspace />
        <div className="login__brand">
          <img
            className="login__logo"
            src={dark ? logoLight : logo}
            alt="PULIS – Police Unified Local Information System"
          />
        </div>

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
      </section>

      <p className="login__footer">PNP San Jose del Monte City Police Station · Authorized personnel only</p>
    </main>
  )
}
