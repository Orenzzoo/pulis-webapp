import { useEffect, useRef } from 'react'
import { Search } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import logo from '../assets/pulis-logo-light.png' // white-text version for the dark bar
import ProfileMenu from './ProfileMenu.jsx'
import { useSession } from '../session/useSession.js'
import { useUnreadMessages } from '../messages/useMessages.js'
import { useUnreadAnnouncements } from '../announcements/useAnnouncements.js'
import AnnouncementBanner from './AnnouncementBanner.jsx'
import { useRecords } from '../records/useRecords.js'
import { waitingFor } from '../utils/routes.js'

// Typing "/" anywhere outside a text field jumps to search, as the hint in the box says.
function useSlashToSearch(inputRef) {
  useEffect(() => {
    function onKey(e) {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
      const el = document.activeElement
      if (el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))) return
      e.preventDefault()
      inputRef.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inputRef])
}

// Shared by every role: logo on the left, links (icon + label, gold underline on the current page)
// centred, search and the account menu on the right. `nav` items with `to` are built pages; the
// rest show dimmed as "coming soon". `badge: 'messages'`, `'announcements'` or `'approvals'`
// (documents waiting at this department's stop on a path) shows that count on the item. Department roles also get the Chief's newest unread announcement as a strip below.
export default function TopBar({ nav }) {
  const { account } = useSession()
  const { documents } = useRecords()
  const unread = {
    messages: useUnreadMessages(),
    announcements: useUnreadAnnouncements(),
    approvals: waitingFor(documents, account.department).length,
  }
  const searchRef = useRef(null)
  useSlashToSearch(searchRef)

  return (
    <>
      <header className="topbar">
        <div className="topbar__inner">
          <Link to={account.home} className="topbar__brand" aria-label="PULIS home">
            <img src={logo} alt="PULIS" />
          </Link>

          <nav className="topbar__nav" aria-label="Main">
            {nav.map(({ label, Icon, to, end, badge }) =>
              to ? (
                <NavLink
                  key={label}
                  to={to}
                  end={end}
                  className={({ isActive }) => `topbar__link ${isActive ? 'is-active' : ''}`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                  {badge && unread[badge] > 0 && (
                    <span className="topbar__badge" aria-label={`${unread[badge]} unread`}>{unread[badge]}</span>
                  )}
                </NavLink>
              ) : (
                <button key={label} className="topbar__link" disabled title={`${label} – coming soon`}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </button>
              ),
            )}
          </nav>

          <div className="topbar__tools">
            <label className="topbar__search">
              <Search size={15} />
              <input ref={searchRef} placeholder="Search" aria-label="Search documents, requests, personnel" />
              <kbd aria-hidden="true">/</kbd>
            </label>
            <ProfileMenu />
          </div>
        </div>
      </header>
      {account.role !== 'Chief' && <AnnouncementBanner />}
    </>
  )
}
