import { FileText, House, Inbox, Mail, Megaphone, Search } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import logo from '../../../assets/pulis-logo.jpg'

// `to` set = built page; otherwise the item is shown but not yet clickable.
const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { label: 'Requests', Icon: Inbox, to: '/admin/requests' },
  { label: 'Documents', Icon: FileText },
  { label: 'Messages', Icon: Mail },
  { label: 'Directives', Icon: Megaphone },
]

export default function TopBar() {
  return (
    <header className="topbar">
      <label className="topbar__search">
        <Search size={16} />
        <input placeholder="Search documents, requests, personnel" aria-label="Search" />
      </label>

      <nav className="topbar__nav" aria-label="Main">
        {NAV.map(({ label, Icon, to, end }) =>
          to ? (
            <NavLink
              key={label}
              to={to}
              end={end}
              className={({ isActive }) => `topbar__link ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ) : (
            <button key={label} className="topbar__link" disabled title={`${label} – coming soon`}>
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ),
        )}
      </nav>

      <div className="topbar__user">
        <span className="topbar__dept">
          <small>Signed in to</small>
          Admin Department
        </span>
        <img className="topbar__logo" src={logo} alt="PULIS" />
        <span className="topbar__avatar" aria-label="Admin Staff">AS</span>
      </div>
    </header>
  )
}
