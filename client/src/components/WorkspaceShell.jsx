import { Link, useLocation } from 'react-router-dom'
import { useLayoutEffect, useRef, useState } from 'react'
import AccountModal from './AccountModal.jsx'
import ProfileMenu from './ProfileMenu.jsx'
import WorkspaceAppearance from './WorkspaceAppearance.jsx'
import WorkspaceLogo from './WorkspaceLogo.jsx'
import { WorkspaceDestinations } from './WorkspaceNavigation.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { useSession } from '../session/useSession.js'
import { useWorkspaceAppearance } from '../utils/useWorkspaceAppearance.js'
import { workspaceDestination } from '../utils/workspaceNavigation.js'
import './WorkspaceTheme.css'
import './WorkspaceShell.css'
import './WorkspaceCompact.css'

export default function WorkspaceShell({ title, label, homeLabel, destinations, children }) {
  const [appearance, changeAppearance] = useWorkspaceAppearance()
  const [settings, setSettings] = useState(null)
  const { account, updateAccount } = useSession()
  const shell = useRef(null)
  const pendingFocus = useRef(null)
  const location = useLocation()
  const home = destinations[0].to

  useLayoutEffect(() => {
    if (pendingFocus.current !== location.pathname) return
    pendingFocus.current = null
    shell.current?.querySelector('#workspace-content h1')?.focus({ preventScroll: true })
  }, [location.pathname])

  function requestPageFocus(pathname) {
    pendingFocus.current = pathname
  }

  function openAccountSettings(tab, trigger) {
    setSettings({ tab, trigger })
  }

  function closeAccountSettings() {
    const source = settings.trigger
    setSettings(null)
    requestAnimationFrame(() => {
      const visibleTrigger = source?.getClientRects().length ? source :
        Array.from(shell.current?.querySelectorAll('.profile__trigger') ?? []).find((button) => button.getClientRects().length)
      visibleTrigger?.focus({ preventScroll: true })
    })
  }

  return (
    <WorkspaceShellContext.Provider value={{ appearance, changeAppearance, destinations, title, openAccountSettings, requestPageFocus }}>
      <div className="workspace" data-appearance={appearance} ref={shell}>
        <a className="workspace-skip" href="#workspace-content">Skip to main content</a>
        <aside className="workspace-sidebar" aria-label={label}>
          <Link className="workspace-brand" to={location.pathname === home ? location : workspaceDestination(home, true)}
            replace={location.pathname === home} aria-label={homeLabel}>
            <WorkspaceLogo appearance={appearance} />
          </Link>
          <div className="workspace-nav">
            <h2>{title}</h2>
            <WorkspaceDestinations />
          </div>
          <footer className="workspace-preferences">
            <WorkspaceAppearance appearance={appearance} onChange={changeAppearance} />
            <ProfileMenu embedded />
          </footer>
        </aside>
        {children}
        {settings && (
          <AccountModal account={account} initialTab={settings.tab} workspace onSave={updateAccount} onClose={closeAccountSettings} />
        )}
      </div>
    </WorkspaceShellContext.Provider>
  )
}
