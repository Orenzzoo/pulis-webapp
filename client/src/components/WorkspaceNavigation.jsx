import { useContext, useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, PanelLeft } from 'lucide-react'
import { Link, NavLink, useLocation, useSearchParams } from 'react-router-dom'
import WorkspaceLogo from './WorkspaceLogo.jsx'
import WorkspaceSearch from './WorkspaceSearch.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { isSlashShortcut } from '../search/useSearchBox.js'
import { useRecords } from '../records/useRecords.js'
import { useSession } from '../session/useSession.js'
import { useUnreadMessages } from '../messages/useMessages.js'
import { useUnreadAnnouncements } from '../announcements/useAnnouncements.js'
import { waitingFor } from '../utils/routes.js'
import { cameFromWorkspace, classicDestination, workspaceDestination } from '../utils/workspaceNavigation.js'
import '../pages/admin/WorkspaceApprovals.css'

const BADGE_LABEL = { messages: 'unread', announcements: 'unread', approvals: 'waiting for approval' }

// Slim strip on a Classic page opened from the workspace menu.
export function ClassicBackNotice({ page, home }) {
  const [params] = useSearchParams()
  if (!cameFromWorkspace(params)) return null
  return (
    <p className="classic-notice" role="status">
      <span>{page} opens in the original view for now.</span>
      <Link to={workspaceDestination(home, true)}>Back to workspace</Link>
    </p>
  )
}

export function WorkspaceDestinations({ onNavigate }) {
  const { destinations, requestPageFocus } = useContext(WorkspaceShellContext)
  const location = useLocation()
  const { account } = useSession()
  const { documents } = useRecords()
  // Same counts as the Classic top bar.
  const counts = {
    messages: useUnreadMessages(),
    announcements: useUnreadAnnouncements(),
    approvals: waitingFor(documents, account.department).length,
  }

  function follow(event, to) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    onNavigate?.()
    if (to === location.pathname || (!onNavigate && event.detail !== 0)) return
    requestPageFocus(to)
  }

  return (
    <nav aria-label="Main">
      {destinations.map(({ title, to, Icon, badge, classic }) => {
        const count = badge ? counts[badge] : 0
        const label = [title, classic && 'opens in the original view', count > 0 && `${count} ${BADGE_LABEL[badge]}`]
          .filter(Boolean).join(', ')
        return (
          <NavLink key={to} to={classic ? classicDestination(to)
            : location.pathname === to ? location : workspaceDestination(to, true)}
            replace={!classic && location.pathname === to} end
            aria-label={label === title ? undefined : label}
            title={classic ? 'Opens in the original view' : undefined}
            onClick={(event) => (classic ? onNavigate?.() : follow(event, to))}>
            <Icon aria-hidden="true" />
            <span className="workspace-nav-label">
              <span className="workspace-nav-title">{title}</span>
            </span>
            {classic && <ArrowUpRight className="workspace-nav-hint" aria-hidden="true" />}
            {count > 0 && <span className="workspace-nav-badge" aria-hidden="true">{count}</span>}
          </NavLink>
        )
      })}
    </nav>
  )
}

export default function WorkspaceNavigation() {
  const { title } = useContext(WorkspaceShellContext)
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const root = useRef(null)
  const trigger = useRef(null)
  const panel = useRef(null)

  useEffect(() => {
    if (!open) return
    panel.current?.querySelector('[aria-current="page"]')?.focus()

    function handleOutside(event) {
      if (!root.current?.contains(event.target)) setOpen(false)
    }

    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [open])

  // On a narrow screen the sidebar (and its search) is hidden: "/" opens this menu instead.
  useEffect(() => {
    function onKey(event) {
      if (!isSlashShortcut(event) || !trigger.current?.getClientRects().length) return
      event.preventDefault()
      setOpen(true)
      requestAnimationFrame(() => panel.current?.querySelector('input')?.focus())
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function close() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className="workspace-compact-nav" ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        // Escape in the search box closes its results first (it marks the event handled).
        if (open && event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
      }}>
      <button className="workspace-chrome-button" type="button" ref={trigger} aria-label="Navigation"
        aria-controls={panelId} aria-expanded={open} title="Navigation" onClick={() => setOpen((value) => !value)}>
        <PanelLeft aria-hidden="true" />
      </button>
      <div className="workspace-nav workspace-nav-panel" id={panelId} ref={panel} hidden={!open}>
        <div className="workspace-nav-panel-brand"><WorkspaceLogo width={130} alt="PULIS" /></div>
        <WorkspaceSearch onNavigate={close} />
        <h2>{title}</h2>
        <WorkspaceDestinations onNavigate={close} />
      </div>
    </div>
  )
}
