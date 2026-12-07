import { useRef } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import PcrStoreProvider from './store/PcrStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import { LayoutSwitchGuardContext } from '../../components/layoutSwitchGuard.js'
import RequireRole from '../../session/RequireRole.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import { CLASSIC_PAGES, NAV, WORKSPACE_NAV } from './utils/navigation.js'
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
  const page = CLASSIC_PAGES[pagePath(useLocation().pathname)]
  const switchGuard = useRef(null)

  return (
    <RequireRole role="PCR">
      <PcrStoreProvider>
        <LayoutSwitchGuardContext.Provider value={switchGuard}>
          {workspace ? (
            <WorkspaceShell title="PCR" label="PCR workspace" homeLabel="PULIS PCR" destinations={WORKSPACE_NAV}>
              <Outlet />
            </WorkspaceShell>
          ) : (
            <div className="admin">
              <TopBar nav={NAV} />
              {page && <ClassicBackNotice page={page} home="/pcr" />}
              <Outlet />
            </div>
          )}
        </LayoutSwitchGuardContext.Provider>
      </PcrStoreProvider>
    </RequireRole>
  )
}
