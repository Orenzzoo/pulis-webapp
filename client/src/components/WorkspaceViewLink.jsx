import { useContext } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LayoutSwitchGuardContext } from './layoutSwitchGuard.js'
import { workspaceSearch } from '../utils/workspaceNavigation.js'

// className lets a page restyle the link (Admin Home shows it as a quiet text link).
export default function WorkspaceViewLink({ toWorkspace = false, className }) {
  const { search, hash } = useLocation()
  const guard = useContext(LayoutSwitchGuardContext)
  const to = { search: workspaceSearch(search, toWorkspace).toString(), hash }

  // Plain left clicks only: a new tab or window leaves this page, and its draft, alone.
  function guarded(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    if (guard?.current?.(to, event.currentTarget)) event.preventDefault()
  }

  return (
    <Link
      className={className ?? (toWorkspace ? 'btn btn--ghost' : 'workspace-original')}
      to={to}
      onClick={guarded}
    >
      {toWorkspace ? 'Try workspace view' : 'Original view'}
    </Link>
  )
}
