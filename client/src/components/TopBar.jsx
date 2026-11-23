import { Search } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import logo from '../assets/pulis-logo-light.png' // white-text version for the dark bar
import ProfileMenu from './ProfileMenu.jsx'
import { useSession } from '../session/useSession.js'

// Shared by every role. `nav` items with `to` are built pages; the rest show as "coming soon".
export default function TopBar({ nav }) {
  const { account } = useSession()
  return (
    <header className="topbar">
      <label className="topbar__search">
        <Search size={16} />
        <input placeholder="Search documents, requests, personnel" aria-label="Search" />
      </label>

      <nav className="topbar__nav" aria-label="Main">
        {nav.map(({ label, Icon, to, end }) =>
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
          {account.department}
        </span>
        <img className="topbar__logo" src={logo} alt="PULIS" />
        <ProfileMenu />
      </div>
    </header>
  )
}
