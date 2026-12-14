import { useId, useState } from 'react'
import { Eye, EyeOff, Info } from 'lucide-react'
import WorkspaceAppearance from '../components/WorkspaceAppearance.jsx'
import WorkspaceLogo from '../components/WorkspaceLogo.jsx'
import WorkspaceViewLink from '../components/WorkspaceViewLink.jsx'
import { useTheme } from '../theme/useTheme.js'
import { useWorkspaceView } from '../theme/useWorkspaceView.js'
import '../components/WorkspaceTheme.css'
import './WorkspaceLogin.css'

export default function WorkspaceLogin({ username, setUsername, password, setPassword, demoAccounts, demoRole, isLiveAuth, submitting, error, onSubmit }) {
  const { prefs, set } = useTheme()
  useWorkspaceView()
  const [showPassword, setShowPassword] = useState(false)
  const [inspected, setInspected] = useState(false)
  const fieldId = useId()
  const unmatched = !isLiveAuth && inspected && username.trim() && !demoRole

  return (
    <main className="workspace-login">
      <div className="signin">
        <div className="signin__toolbar">
          <WorkspaceAppearance appearance={prefs.mode} onChange={(mode) => set('mode', mode)} />
          <WorkspaceViewLink />
        </div>
        <section className="signin__window" aria-labelledby={`${fieldId}-title`}>
          <header className="signin__brand">
            <WorkspaceLogo width={174} alt="PULIS – Police Unified Local Information System" />
            <p>PNP San Jose del Monte City Police Station</p>
          </header>

          <form className="signin__form" onSubmit={onSubmit}>
            {error && <p className="login__error" role="alert">{error}</p>}
            <h1 id={`${fieldId}-title`}>Sign in</h1>
            <div className="signin__field">
              <label htmlFor={`${fieldId}-username`}>Username</label>
              <input id={`${fieldId}-username`} name="username" value={username} onChange={(event) => setUsername(event.target.value)}
                onBlur={() => setInspected(true)} aria-describedby={`${fieldId}-routing`} placeholder={isLiveAuth ? undefined : "e.g. admin.staff"} required={isLiveAuth} autoComplete="username"
                autoCapitalize="none" spellCheck={false} data-unmatched={Boolean(unmatched)} />
              {!isLiveAuth && <p id={`${fieldId}-routing`} className={unmatched ? 'signin__advice' : 'signin__hint'} aria-live="polite">
                {unmatched && <Info size={15} aria-hidden="true" />}
                {unmatched ? 'This username doesn’t match a demo account. Signing in opens the Admin workspace.' :
                  inspected && demoRole ? `Signing in opens the ${demoRole} workspace.` : 'Leave blank to open the Admin workspace.'}
              </p>}
            </div>
            <div className="signin__field">
              <label htmlFor={`${fieldId}-password`}>Password {!isLiveAuth && <span>(optional)</span>}</label>
              <div className="signin__password">
                <input id={`${fieldId}-password`} name="password" type={showPassword ? 'text' : 'password'} value={password}
                  onChange={(event) => setPassword(event.target.value)} aria-describedby={`${fieldId}-demo`} autoComplete="current-password" required={isLiveAuth} />
                <button type="button" className="signin__reveal" aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-controls={`${fieldId}-password`} onClick={() => setShowPassword((shown) => !shown)}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button className="signin__submit" type="submit" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
          </form>

          {!isLiveAuth && <section className="signin__demo" aria-labelledby={`${fieldId}-demo-title`}>
            <h2 id={`${fieldId}-demo-title`}>Demo environment</h2>
            <p id={`${fieldId}-demo`}>Use fictional information. This preview ignores passwords.</p>
            <dl>
              {demoAccounts.map(({ role, username: demoUsername }) => (
                <div key={role}><dt>{role}</dt><dd><code>{demoUsername}</code></dd></div>
              ))}
            </dl>
          </section>}
        </section>
      </div>
    </main>
  )
}
