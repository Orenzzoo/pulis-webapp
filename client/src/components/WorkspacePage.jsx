import { useContext, useId, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import ProfileMenu from './ProfileMenu.jsx'
import WorkspaceAppearance from './WorkspaceAppearance.jsx'
import WorkspaceNavigation from './WorkspaceNavigation.jsx'
import WorkspaceViewLink from './WorkspaceViewLink.jsx'
import { WorkspaceShellContext } from './workspaceShellContext.js'
import './WorkspacePage.css'

export function WorkspaceSearch({ label, value, onChange }) {
  const input = useRef(null)

  function clear() {
    onChange('')
    input.current?.focus()
  }

  return (
    <div className="workspace-search">
      <Search size={16} strokeWidth={1.65} aria-hidden="true" />
      <input ref={input} value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} />
      {value && (
        <button type="button" className="workspace-icon-button" onClick={clear} aria-label="Clear search">
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export default function WorkspacePage({
  title, headingRef, search, searchActive = false, hideSearchOnMobile = false, actions, scroll = false, footer, feedback, className = '', children,
}) {
  const { appearance, changeAppearance } = useContext(WorkspaceShellContext)
  const [searchOpen, setSearchOpen] = useState(false)
  const searchId = useId()
  const searchButton = useRef(null)
  const searchPanel = useRef(null)

  function toggleSearch() {
    if (searchOpen) {
      setSearchOpen(false)
      searchButton.current?.focus()
      return
    }
    setSearchOpen(true)
    requestAnimationFrame(() => searchPanel.current?.querySelector('input')?.focus())
  }

  return (
    <main className={`workspace-main${className ? ` ${className}` : ''}`} id="workspace-content" tabIndex={-1}>
      <header className={`workspace-toolbar${search ? ' has-search' : ''}${searchOpen ? ' is-search-open' : ''}${hideSearchOnMobile ? ' is-inspecting' : ''}`}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !searchOpen || !searchButton.current?.getClientRects().length) return
          if (event.target !== searchButton.current && !searchPanel.current?.contains(event.target)) return
          event.preventDefault()
          toggleSearch()
        }}>
        <WorkspaceNavigation />
        <h1 ref={headingRef} tabIndex={-1}>{title}</h1>
        {search && (
          <>
            <button type="button" ref={searchButton} className="workspace-chrome-button workspace-search-trigger"
              aria-label={searchOpen ? 'Close search' : searchActive ? 'Show search, filter active' : 'Show search'}
              aria-expanded={searchOpen} aria-controls={searchId} data-filtered={searchActive} title="Search" onClick={toggleSearch}>
              {searchOpen ? <X aria-hidden="true" /> : <Search aria-hidden="true" />}
            </button>
            <div className="workspace-search-panel" id={searchId} ref={searchPanel}>
              {search}
            </div>
          </>
        )}
        <WorkspaceViewLink />
        <div className="workspace-toolbar-actions">{actions}</div>
        <div className="workspace-compact-account">
          <ProfileMenu embedded compactAppearance={<WorkspaceAppearance appearance={appearance} onChange={changeAppearance} />} />
        </div>
      </header>

      {scroll ? <div className="workspace-page-scroll">{children}</div> : children}

      <footer className="workspace-statusbar">
        <span className={feedback ? 'workspace-feedback' : undefined} role="status">{feedback || footer}</span>
        <span className="workspace-demo"><strong>Demo workspace</strong> <span className="workspace-demo-note">Changes reset on reload or sign-out.</span></span>
      </footer>
    </main>
  )
}
