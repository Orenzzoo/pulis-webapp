import { Suspense } from 'react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useAdminSearch } from './utils/useAdminSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import { CLASSIC_PAGES, NAV, WORKSPACE_NAV } from './utils/navigation.js'
import './Admin.css'

export default function AdminLayout() {
  const [params] = useSearchParams()
  const preview = usesWorkspace(params)
  const { pathname } = useLocation()

  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        {preview ? (
          <WorkspaceShell title="Administration" label="Admin workspace" homeLabel="PULIS overview" destinations={WORKSPACE_NAV}
            useSearchExtras={useAdminSearch}>
            <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><Outlet /></Suspense>
          </WorkspaceShell>
        ) : (
          <RoleShell nav={NAV} useSearchExtras={useAdminSearch} notice={CLASSIC_PAGES[pathname] && <ClassicBackNotice page={CLASSIC_PAGES[pathname]} home="/admin" />} />
        )}
      </AdminStoreProvider>
    </RequireRole>
  )
}
