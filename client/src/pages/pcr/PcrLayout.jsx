import { Navigate, useLocation } from 'react-router-dom'
import PcrStoreProvider from './store/PcrStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { usePcrSearch } from './utils/usePcrSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
import { SHELL_NAV } from './utils/navigation.js'
import { pcrLegacyRedirect } from './utils/pcrView.js'
// Base styles (top bar, cards, buttons, forms, modal) still live with the admin pages.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'

// PCR has one interface, Concept B. Its Workspace was consolidated into it, so a legacy
// `?layout=workspace` link opens the same page without it, and a report opened on the Daily report
// page (`/pcr?id=…`) opens in Submitted reports. Every other parameter and the hash are kept, and
// the redirect replaces the history entry, so Back doesn't bounce. The store sits above the pages,
// so submitted reports are shared by both; the draft lives in utils/pcrDraft.js.
export default function PcrLayout() {
  const legacy = pcrLegacyRedirect(useLocation())

  return (
    <RequireRole role="PCR">
      <PcrStoreProvider>
        {legacy ? <Navigate to={legacy} replace /> : <RoleShell nav={SHELL_NAV} useSearchExtras={usePcrSearch} />}
      </PcrStoreProvider>
    </RequireRole>
  )
}
