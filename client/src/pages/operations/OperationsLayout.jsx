import { Suspense } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useOpsSearch } from './utils/useOpsSearch.js'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import RequireRole from '../../session/RequireRole.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import { CLASSIC_PAGES, NAV, WORKSPACE_NAV } from './utils/navigation.js'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

export default function OperationsLayout() {
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const { pathname } = useLocation()

  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        {workspace ? (
          <WorkspaceShell title="Operations" label="Operations workspace" homeLabel="PULIS operations" destinations={WORKSPACE_NAV}
            useSearchExtras={useOpsSearch}>
            <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><Outlet /></Suspense>
          </WorkspaceShell>
        ) : (
          <RoleShell nav={NAV} useSearchExtras={useOpsSearch} notice={CLASSIC_PAGES[pathname] && <ClassicBackNotice page={CLASSIC_PAGES[pathname]} home="/operations" />} />
        )}
      </OpsStoreProvider>
    </RequireRole>
  )
}
