import { Link } from 'react-router-dom'
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Shield, Sun } from 'lucide-react'
import ProfileMenu from './ProfileMenu.jsx'
import GlobalSearch from './GlobalSearch.jsx'
import { useNoExtraSearch } from '../search/useSearchItems.js'
import { useSession } from '../session/useSession.js'
import { useTheme } from '../theme/useTheme.js'

export default function TopBar({
  nav, useSearchExtras = useNoExtraSearch, page, collapsed, drawerOpen, onToggleSidebar, onOpenDrawer,
}) {
  const { account } = useSession()
  const { dark, set } = useTheme()
  const SidebarIcon = collapsed ? PanelLeftOpen : PanelLeftClose

  return (
    <header className="shell-header">
      <button
        type="button"
        className="shell-icon shell-header__collapse"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
        onClick={onToggleSidebar}
      >
        <SidebarIcon size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        className="shell-icon shell-header__drawer"
        aria-label="Open navigation"
        aria-expanded={drawerOpen}
        aria-controls="shell-drawer"
        onClick={onOpenDrawer}
      >
        <Menu size={18} aria-hidden="true" />
      </button>
      <Link to={account.home} className="shell-header__brand" aria-label="PULIS home">
        <Shield size={16} strokeWidth={1.75} aria-hidden="true" />
        <strong>PULIS</strong>
      </Link>
      <div className="shell-header__breadcrumb">
        <span className="shell-header__workspace">{account.department}</span>
        <span className="shell-header__page">{page}</span>
      </div>
      <div className="shell-header__tools">
        <GlobalSearch nav={nav} useExtras={useSearchExtras} />
        <button
          type="button"
          className="shell-icon shell-header__theme"
          aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={() => set('mode', dark ? 'light' : 'dark')}
        >
          {dark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        </button>
        <ProfileMenu />
      </div>
    </header>
  )
}
