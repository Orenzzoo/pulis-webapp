import { useMemo } from 'react'
import { Link, NavLink } from 'react-router-dom'
import logo from '../assets/pulis-logo-light.png' // white-text version for the dark bar
import ProfileMenu from './ProfileMenu.jsx'
import GlobalSearch from './GlobalSearch.jsx'
import { useNoExtraSearch } from '../search/useSearchItems.js'
import { useSession } from '../session/useSession.js'
import { useUnreadMessages } from '../messages/useMessages.js'
import { useUnreadAnnouncements } from '../announcements/useAnnouncements.js'
import AnnouncementBanner from './AnnouncementBanner.jsx'
import { useRecords } from '../records/useRecords.js'
import { useActivity } from '../records/useActivity.js'
import { waitingFor } from '../utils/routes.js'

// Shared by every role: logo on the left, links (icon + label, gold underline on the current page)
// centred, search and the account menu on the right. `nav` items with `to` are built pages; the
// rest show dimmed as "coming soon". `badge: 'messages'`, `'announcements'` or `'documents'`
// (new since you last looked, plus anything waiting for your approval) shows that count on the item. Department roles also get the Chief's newest unread announcement as a strip below.
// `useSearchExtras` is a hook from the role's layout returning items only that role can search.
export default function TopBar({ nav, useSearchExtras = useNoExtraSearch, pendingTo = null, onNavigateTab }) {
  const { account } = useSession()
  const { documents } = useRecords()
  const { fresh } = useActivity()
  const documentsBadge = useMemo(() => {
    const waiting = waitingFor(documents, account.department)
    return new Set([...fresh.map((f) => f.id), ...waiting.map((d) => d.id)]).size
  }, [documents, account.department, fresh])
  const unread = {
    messages: useUnreadMessages(),
    announcements: useUnreadAnnouncements(),
    documents: documentsBadge,
  }

  function handleNavClick(e, to, label) {
    if (!onNavigateTab) return
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onNavigateTab(to, label)
  }

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <Link
            to={account.home}
            className="topbar__brand"
            aria-label="PULIS home"
            onClick={(e) => handleNavClick(e, account.home, nav[0]?.label ?? '')}
          >
            <img src={logo} alt="PULIS" />
          </Link>

          <nav className="topbar__nav" aria-label="Main">
            {nav.map(({ label, Icon, to, end, badge }) =>
              to ? (
                <NavLink
                  key={label}
                  to={to}
                  end={end}
                  onClick={(e) => handleNavClick(e, to, label)}
                  className={({ isActive }) => {
                    const active = pendingTo ? pendingTo === to : isActive
                    return `topbar__link ${active ? 'is-active' : ''}`
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  {badge && unread[badge] > 0 && (
                    <span className="topbar__badge" aria-label={`${unread[badge]} unread`}>{unread[badge]}</span>
                  )}
                </NavLink>
              ) : (
                <button key={label} type="button" className="topbar__link" disabled title={`${label} – coming soon`}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </button>
              ),
            )}
          </nav>

          <div className="topbar__tools">
            <GlobalSearch nav={nav} useExtras={useSearchExtras} />
            <ProfileMenu />
          </div>
        </div>
      </header>
      {account.role !== 'Chief' && <AnnouncementBanner />}
    </>
  )
}
