import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, User } from 'lucide-react'
import { useSession } from '../session/useSession.js'
import { usesWorkspace, workspaceDestination } from '../utils/workspaceNavigation.js'
import WorkspaceViewLink from '../components/WorkspaceViewLink.jsx'
import logo from '../assets/pulis-logo.png'
import WorkspaceLogin from './WorkspaceLogin.jsx'
import './Login.css'

export default function Login() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const { signIn, demoAccounts, demoRoleFor } = useSession()

  // No backend yet, so nothing is checked: "ops.staff" opens Operations, "pcr.staff" opens PCR, anything else
  // (even blank) opens Admin. Each user lands on their role's home page.
  function handleSubmit(e) {
    e.preventDefault()
    const user = signIn(username)
    navigate(workspaceDestination(user.home, workspace))
  }

  if (workspace) {
    return <WorkspaceLogin username={username} setUsername={setUsername} password={password} setPassword={setPassword}
      demoAccounts={demoAccounts} demoRole={demoRoleFor(username)} onSubmit={handleSubmit} />
  }

  return (
    <main className="login">
      <div className="login__overlay" />

      <section className="login__panel">
        <img className="login__logo" src={logo} alt="PULIS – Police Unified Local Information System" />

        <form className="login__card" onSubmit={handleSubmit}>
          <div className="login__intro">
            <h1>Sign in</h1>
            <p>Use the account issued by your system administrator.</p>
          </div>

          <label className="login__field">
            <span>Username</span>
            <div className="login__input">
              <User size={17} />
              <input
                autoComplete="username"
                placeholder="e.g. jdelacruz"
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

          <button className="login__btn" type="submit">
            Sign in
          </button>

          <p className="login__help">Forgot your password? Ask the Admin department to reset it.</p>
          <p className="login__demo">
            No login yet: leave it blank for Admin, or type <code>ops.staff</code> (Operations) or <code>pcr.staff</code> (PCR).
          </p>
          <div className="login__compare"><WorkspaceViewLink toWorkspace /></div>
        </form>
      </section>

      <p className="login__footer">PNP San Jose del Monte City Police Station · Authorized personnel only</p>
    </main>
  )
}
