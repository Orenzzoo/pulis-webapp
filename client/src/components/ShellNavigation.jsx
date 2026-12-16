import { useEffect, useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'

function Navigation({ nav, unread, pendingTo, onNavigateTab }) {
  return (
    <nav className="shell-nav" aria-label="Main">
      {nav.map(({ label, Icon, to, end, badge, badgeLabel = 'unread', group }, index) => {
        const count = unread[badge] ?? 0
        return (
          <div key={to ?? label}>
            {group && group !== nav[index - 1]?.group && <div className="shell-nav__group">{group}</div>}
            <NavLink
              to={to}
              end={end}
              title={label}
              className={({ isActive }) => `shell-nav__link ${(pendingTo ? pendingTo === to : isActive) ? 'is-active' : ''}`}
              onClick={(event) => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                onNavigateTab(to, label)
              }}
            >
              <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
              <span className="shell-nav__label">{label}</span>
              {count > 0 && <span className="shell-nav__count" aria-label={`${count} ${badgeLabel}`}>{count}</span>}
            </NavLink>
          </div>
        )
      })}
    </nav>
  )
}

export default function ShellNavigation({ department, drawerOpen, onClose, ...navigation }) {
  const dialog = useRef(null)
  useEffect(() => {
    const panel = dialog.current
    if (drawerOpen && !panel.open) panel.showModal()
    else if (!drawerOpen && panel.open) panel.close()
  }, [drawerOpen])

  return (
    <>
      <aside className="shell-sidebar">
        <Navigation {...navigation} />
        <p className="shell-sidebar__department">{department}</p>
      </aside>
      <dialog
        id="shell-drawer"
        ref={dialog}
        className="shell-drawer"
        aria-label="Navigation"
        onClose={onClose}
        onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      >
        <div className="shell-drawer__content">
          <div className="shell-drawer__header">
            <strong>{department}</strong>
            <button type="button" className="shell-icon" aria-label="Close navigation" onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <Navigation {...navigation} />
        </div>
      </dialog>
    </>
  )
}
