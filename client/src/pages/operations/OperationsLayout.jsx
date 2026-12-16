import { Navigate, useLocation } from 'react-router-dom'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useOpsSearch } from './utils/useOpsSearch.js'
import { useOpsBadges } from './utils/useOpsBadges.js'
import RequireRole from '../../session/RequireRole.jsx'
import { NAV } from './utils/navigation.js'
import { opsLegacyRedirect } from './utils/interventionsView.js'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

// Operations has one interface, Concept B. Its Workspace was retired, so a legacy `?layout=workspace`
// link opens the same page without it, and the old Submitted reports page opens Interventions. Every
// other parameter and the hash are kept, and the redirect replaces the history entry.
export default function OperationsLayout() {
  const legacy = opsLegacyRedirect(useLocation())

  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        {legacy ? <Navigate to={legacy} replace /> : <RoleShell nav={NAV} useSearchExtras={useOpsSearch} useBadgeExtras={useOpsBadges} />}
      </OpsStoreProvider>
    </RequireRole>
  )
}
