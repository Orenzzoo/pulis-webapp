import { useContext, useEffect, useId, useRef, useState } from 'react'
import { PanelLeft } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import WorkspaceLogo from './WorkspaceLogo.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import { workspaceDestination } from '../utils/workspaceNavigation.js'

export function WorkspaceDestinations({ onNavigate }) {
  const { destinations, requestPageFocus } = useContext(WorkspaceShellContext)
  const location = useLocation()

  function follow(event, to) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    onNavigate?.()
    if (to === location.pathname || (!onNavigate && event.detail !== 0)) return
    requestPageFocus(to)
  }

  return (
    <nav aria-label="Main">
      {destinations.map(({ title, to, Icon }) => (
        <NavLink key={to} to={location.pathname === to ? location : workspaceDestination(to, true)}
          replace={location.pathname === to} end onClick={(event) => follow(event, to)}>
          <Icon aria-hidden="true" />
          {title}
        </NavLink>
      ))}
    </nav>
  )
}

export default function WorkspaceNavigation() {
  const { appearance, title } = useContext(WorkspaceShellContext)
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
        if (open && event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
      <button className="workspace-chrome-button" type="button" ref={trigger} aria-label="Navigation"
        aria-controls={panelId} aria-expanded={open} title="Navigation" onClick={() => setOpen((value) => !value)}>
        <PanelLeft aria-hidden="true" />
      </button>
      <div className="workspace-nav workspace-nav-panel" id={panelId} ref={panel} hidden={!open}>
        <div className="workspace-nav-panel-brand"><WorkspaceLogo appearance={appearance} width={130} alt="PULIS" /></div>
        <h2>{title}</h2>
        <WorkspaceDestinations onNavigate={close} />
      </div>
    </div>
  )
}
