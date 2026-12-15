import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { lazy, useLayoutEffect, useRef, useState } from 'react'
import LazyModal from './LazyModal.jsx'
import ProfileMenu from './ProfileMenu.jsx'
import WorkspaceAppearance from './WorkspaceAppearance.jsx'
import WorkspaceLogo from './WorkspaceLogo.jsx'
import WorkspaceSearch from './WorkspaceSearch.jsx'
import { WorkspaceDestinations } from './WorkspaceNavigation.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { useNoExtraSearch } from '../search/useSearchItems.js'
import { useSession } from '../session/useSession.js'
import { useTheme } from '../theme/useTheme.js'
import { useWorkspaceView } from '../theme/useWorkspaceView.js'
import { workspaceDestination } from '../utils/workspaceNavigation.js'
import './WorkspaceTheme.css'
import './WorkspaceShell.css'
import './WorkspaceCompact.css'

// Loaded on first open so pages never download the account forms up front.
const AccountModal = lazy(() => import('./AccountModal.jsx'))

// `useSearchExtras` is the role's hook for what only it can search (personnel, forms, reports).
// The search boxes build their items themselves, and only while someone is searching.
export default function WorkspaceShell({ title, label, homeLabel, destinations, useSearchExtras = useNoExtraSearch, children }) {
  const { prefs, set } = useTheme()
  const appearance = prefs.mode
  const changeAppearance = (mode) => set('mode', mode)
  useWorkspaceView()
  const [settings, setSettings] = useState(null)
  const { account, updateAccount, changePassword } = useSession()
  const shell = useRef(null)
  const pendingFocus = useRef(null)
  const location = useLocation()
  const navigationType = useNavigationType()
  const home = destinations[0].to

  // A request lives for the navigation it was made for plus any redirects (REPLACE) that follow it.
  // A result can land on a route that redirects at once (a request found by search goes from
  // Documents to Requests): that first route renders no heading, so the request waits for the
  // route it redirects to. Any other later navigation drops it, so it can't steal focus afterwards.
  // The effect also runs on a new location key: a result on the page already open changes only
  // the query (?id=).
  useLayoutEffect(() => {
    const pending = pendingFocus.current
    if (!pending) return
    const isRedirect = navigationType === 'REPLACE'
    if (pending.seen && !isRedirect) {
      pendingFocus.current = null
      return
    }
    pending.seen = true
    const heading = shell.current?.querySelector('#workspace-content h1')
    if (!heading) return
    pendingFocus.current = null
    heading.focus({ preventScroll: true })
  }, [location.key, location.pathname, navigationType])

  function requestPageFocus() {
    pendingFocus.current = { seen: false }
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
    <WorkspaceShellContext.Provider value={{ appearance, changeAppearance, destinations, title, openAccountSettings, requestPageFocus, useSearchExtras }}>
      <div className="workspace" ref={shell}>
        <a className="workspace-skip" href="#workspace-content">Skip to main content</a>
        <aside className="workspace-sidebar" aria-label={label}>
          <Link className="workspace-brand" to={location.pathname === home ? location : workspaceDestination(home, true)}
            replace={location.pathname === home} aria-label={homeLabel}>
            <WorkspaceLogo />
          </Link>
          <WorkspaceSearch />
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
          <LazyModal onClose={closeAccountSettings}>
            <AccountModal account={account} initialTab={settings.tab} workspace onSave={updateAccount} onChangePassword={changePassword}
              onClose={closeAccountSettings} />
          </LazyModal>
        )}
      </div>
    </WorkspaceShellContext.Provider>
  )
}
