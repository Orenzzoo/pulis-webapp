import { ClipboardList, House, Mail, Search, UserCircle } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import logo from '../../../assets/pulis-logo.jpg'

// Pages not built yet stay as plain buttons.
const NAV = [
  { key: 'documents', label: 'Documents', Icon: ClipboardList },
  { key: 'messages', label: 'Communication', Icon: Mail },
]

export default function TopBar() {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="topbar__icon" aria-label="Search" title="Search">
          <Search size={18} strokeWidth={2.6} />
        </button>
        <span className="topbar__divider" />
        <NavLink
          to="/admin"
          end
          className={({ isActive }) => `topbar__icon ${isActive ? 'is-active' : ''}`}
          aria-label="Home"
          title="Home"
        >
          <House size={17} strokeWidth={2.4} />
        </NavLink>
        {NAV.map(({ key, label, Icon }) => (
          <button key={key} className="topbar__icon" aria-label={label} title={label}>
            <Icon size={17} strokeWidth={2.4} />
          </button>
        ))}
        <button className="topbar__pill">DIRECTIVES</button>
      </div>

      <div className="topbar__right">
        <span className="topbar__dept">ADMIN DEPARTMENT</span>
        <div className="topbar__profile">
          <img src={logo} alt="PULIS" />
          <UserCircle size={26} strokeWidth={2} />
        </div>
      </div>
    </header>
  )
}
