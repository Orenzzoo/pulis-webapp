import { useId, useState } from 'react'
import { Eye, EyeOff, Info } from 'lucide-react'
import WorkspaceAppearance from '../components/WorkspaceAppearance.jsx'
import WorkspaceLogo from '../components/WorkspaceLogo.jsx'
import WorkspaceViewLink from '../components/WorkspaceViewLink.jsx'
import { useWorkspaceAppearance } from '../utils/useWorkspaceAppearance.js'
import '../components/WorkspaceTheme.css'
import './WorkspaceLogin.css'

export default function WorkspaceLogin({ username, setUsername, password, setPassword, demoAccounts, demoRole, onSubmit }) {
  const [appearance, setAppearance] = useWorkspaceAppearance()
  const [showPassword, setShowPassword] = useState(false)
  const [inspected, setInspected] = useState(false)
  const fieldId = useId()
  const unmatched = inspected && username.trim() && !demoRole

  return (
    <main className="workspace-login" data-appearance={appearance}>
      <div className="signin">
        <div className="signin__toolbar">
          <WorkspaceAppearance appearance={appearance} onChange={setAppearance} />
          <WorkspaceViewLink />
        </div>
        <section className="signin__window" aria-labelledby={`${fieldId}-title`}>
          <header className="signin__brand">
            <WorkspaceLogo appearance={appearance} width={174} alt="PULIS – Police Unified Local Information System" />
            <p>PNP San Jose del Monte City Police Station</p>
          </header>

          <form className="signin__form" onSubmit={onSubmit} autoComplete="off">
            <h1 id={`${fieldId}-title`}>Sign in</h1>
            <div className="signin__field">
              <label htmlFor={`${fieldId}-username`}>Username</label>
              <input id={`${fieldId}-username`} name="username" value={username} onChange={(event) => setUsername(event.target.value)}
                onBlur={() => setInspected(true)} aria-describedby={`${fieldId}-routing`} placeholder="e.g. admin.staff"
                autoCapitalize="none" spellCheck={false} data-unmatched={Boolean(unmatched)} />
              <p id={`${fieldId}-routing`} className={unmatched ? 'signin__advice' : 'signin__hint'} aria-live="polite">
                {unmatched && <Info size={15} aria-hidden="true" />}
                {unmatched ? 'This username doesn’t match a demo account. Signing in opens the Admin workspace.' :
                  inspected && demoRole ? `Signing in opens the ${demoRole} workspace.` : 'Leave blank to open the Admin workspace.'}
              </p>
            </div>
            <div className="signin__field">
              <label htmlFor={`${fieldId}-password`}>Password <span>(optional)</span></label>
              <div className="signin__password">
                <input id={`${fieldId}-password`} name="password" type={showPassword ? 'text' : 'password'} value={password}
                  onChange={(event) => setPassword(event.target.value)} aria-describedby={`${fieldId}-demo`} autoComplete="off" />
                <button type="button" className="signin__reveal" aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-controls={`${fieldId}-password`} onClick={() => setShowPassword((shown) => !shown)}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button className="signin__submit" type="submit">Sign in</button>
          </form>

          <section className="signin__demo" aria-labelledby={`${fieldId}-demo-title`}>
            <h2 id={`${fieldId}-demo-title`}>Demo environment</h2>
            <p id={`${fieldId}-demo`}>Use fictional information. This preview ignores passwords.</p>
            <dl>
              {demoAccounts.map(({ role, username: demoUsername }) => (
                <div key={role}><dt>{role}</dt><dd><code>{demoUsername}</code></dd></div>
              ))}
            </dl>
          </section>
        </section>
      </div>
    </main>
  )
}
