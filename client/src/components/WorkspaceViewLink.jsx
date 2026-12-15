import { useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutSwitchGuardContext } from './layoutSwitchGuard.js'
import { workspaceSearch } from '../utils/workspaceNavigation.js'

// The way out of the Operations and PCR Workspace pages, back to the same page in Concept B. Concept B
// offers no way in: the Workspace is kept only for legacy `?layout=workspace` links.
export default function WorkspaceViewLink() {
  const { search, hash } = useLocation()
  const guard = useContext(LayoutSwitchGuardContext)
  const to = { search: workspaceSearch(search, false).toString(), hash }

  // Plain left clicks only: a new tab or window leaves this page, and its draft, alone.
  function guarded(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    if (guard?.current?.(to, event.currentTarget)) event.preventDefault()
  }

  return (
    <Link
      className="workspace-original"
      to={to}
      onClick={guarded}
    >
      Original view
    </Link>
  )
}
