import { Suspense } from 'react'
import { useRef } from 'react'
import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import PcrStoreProvider from './store/PcrStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { usePcrSearch } from './utils/usePcrSearch.js'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import { LayoutSwitchGuardContext } from '../../components/layoutSwitchGuard.js'
import RequireRole from '../../session/RequireRole.jsx'
import { retiredWorkspaceRedirect, usesWorkspace } from '../../utils/workspaceNavigation.js'
import { CLASSIC_PAGES, RETIRED_WORKSPACE_PAGES, SHELL_NAV, WORKSPACE_NAV } from './utils/navigation.js'
// Base styles (top bar, cards, buttons, forms, modal) still live with the admin pages.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

function pagePath(pathname) {
  let path = pathname
  try {
    path = decodeURI(pathname)
  } catch {
    // A malformed escape: keep the raw path, which then matches no page.
  }
  return path.toLowerCase().replace(/\/+$/, '')
}

// The store and the layout-switch guard sit above the Classic/workspace choice, so submitted
// reports survive a switch and the daily report page can ask before a switch discards its draft.
// Only this layout gets the PCR workspace shell; the Chief's PCR page has none and stays Classic.
export default function PcrLayout() {
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  // React Router decodes the path, matches it case-insensitively and ignores a trailing slash; so
  // does the notice.
  const location = useLocation()
  const page = CLASSIC_PAGES[pagePath(location.pathname)]
  // Legacy Workspace links to Documents or Requests open the Concept B page (history entry replaced).
  const retired = retiredWorkspaceRedirect(location, RETIRED_WORKSPACE_PAGES)
  const switchGuard = useRef(null)

  return (
    <RequireRole role="PCR">
      <PcrStoreProvider>
        <LayoutSwitchGuardContext.Provider value={switchGuard}>
          {retired ? <Navigate to={retired} replace /> : workspace ? (
            <WorkspaceShell title="PCR" label="PCR workspace" homeLabel="PULIS PCR" destinations={WORKSPACE_NAV}
              useSearchExtras={usePcrSearch}>
              <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><Outlet /></Suspense>
            </WorkspaceShell>
          ) : (
            <RoleShell nav={SHELL_NAV} useSearchExtras={usePcrSearch} notice={page && <ClassicBackNotice page={page} home="/pcr" />} />
          )}
        </LayoutSwitchGuardContext.Provider>
      </PcrStoreProvider>
    </RequireRole>
  )
}
