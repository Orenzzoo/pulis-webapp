import { Link, matchPath, Navigate, Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { ClipboardList, FileText, History, Mail, Siren } from 'lucide-react'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import RequireRole from '../../session/RequireRole.jsx'
import { usesWorkspace, workspaceDestination, workspaceSearch } from '../../utils/workspaceNavigation.js'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'
import './WorkspaceReports.css'

const NAV = [
  { label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { label: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { label: 'Documents', Icon: FileText, to: '/operations/documents' },
  { label: 'Messages', Icon: Mail },
]
// Documents has no workspace version yet (Phase 2.2), so it is not listed here.
const WORKSPACE_NAV = [
  { title: 'Intervention reports', Icon: ClipboardList, to: '/operations' },
  { title: 'Submitted reports', Icon: History, to: '/operations/reports' },
]
const DOCUMENTS_PATH = '/operations/documents'

// Mirrors React Router's internal decodePath: matchRoutes decodes the pathname before matching, but
// matchPath does not, so /operations/%64ocuments would otherwise miss. An encoded slash stays
// encoded, and a malformed % sequence falls back to the raw path, as in the router.
function decodeRoutePath(pathname) {
  try {
    return pathname.split('/').map((v) => decodeURIComponent(v).replace(/\//g, '%2F')).join('/')
  } catch {
    return pathname
  }
}

export default function OperationsLayout() {
  const [params] = useSearchParams()
  const location = useLocation()
  const workspace = usesWorkspace(params)

  // Documents has no workspace page: drop only the layout parameter and say why. Nothing is stored,
  // so the appearance preference is untouched. Runs inside RequireRole so other users keep its redirect.
  // matchPath applies the router's trailing-slash and case rules; decoding first matches how routes
  // are resolved, so /operations/documents/ and /operations/%64ocuments can't slip past.
  const onDocuments = Boolean(matchPath({ path: DOCUMENTS_PATH, end: true }, decodeRoutePath(location.pathname)))
  const fallback = workspace && onDocuments
  const showFallbackNotice = !workspace && onDocuments && location.state?.workspaceFallback

  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        {fallback ? (
          <Navigate replace to={{ pathname: DOCUMENTS_PATH, search: workspaceSearch(params, false).toString() }}
            state={{ workspaceFallback: true }} />
        ) : workspace ? (
          <WorkspaceShell title="Operations" label="Operations workspace" homeLabel="PULIS operations" destinations={WORKSPACE_NAV}>
            <Outlet />
          </WorkspaceShell>
        ) : (
          <div className="admin">
            <TopBar nav={NAV} />
            {showFallbackNotice && (
              <p className="ops-fallback-notice" role="status">
                Documents doesn't have a workspace view yet.{' '}
                <Link to={workspaceDestination('/operations', true)}>Back to workspace</Link>
              </p>
            )}
            <Outlet />
          </div>
        )}
      </OpsStoreProvider>
    </RequireRole>
  )
}
