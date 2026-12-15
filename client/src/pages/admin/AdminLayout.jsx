import { Navigate, useLocation } from 'react-router-dom'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useAdminSearch } from './utils/useAdminSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
import { withoutWorkspace } from '../../utils/workspaceNavigation.js'
import { NAV } from './utils/navigation.js'
import './Admin.css'

// Admin has one interface, Concept B. Its Workspace was retired, so a legacy `?layout=workspace`
// link opens the same page without it, every other parameter and the hash kept. The redirect
// replaces the history entry, so Back skips the legacy URL.
export default function AdminLayout() {
  const legacy = withoutWorkspace(useLocation())

  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        {legacy ? <Navigate to={legacy} replace /> : <RoleShell nav={NAV} useSearchExtras={useAdminSearch} />}
      </AdminStoreProvider>
    </RequireRole>
  )
}
