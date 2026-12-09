import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, User } from 'lucide-react'
import { useSession } from '../session/useSession.js'
import { useTheme } from '../theme/useTheme.js'
import logo from '../assets/pulis-logo.png'
import logoLight from '../assets/pulis-logo-light.png'
import './Login.css'

export default function Login() {
  const navigate = useNavigate()
  const { dark } = useTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { signIn, isLiveAuth } = useSession()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await signIn(username, password)
      navigate(user.home)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="login">
      <div className="login__overlay" />

      <section className="login__panel">
        {/* Dark lettering in the light theme, white lettering in the dark theme. */}
        <div className="login__brand">
          <img
            className="login__logo"
            src={dark ? logoLight : logo}
            alt="PULIS – Police Unified Local Information System"
          />
        </div>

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
      </section>

      <p className="login__footer">PNP San Jose del Monte City Police Station · Authorized personnel only</p>
    </main>
  )
}
