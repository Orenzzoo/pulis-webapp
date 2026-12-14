import { Suspense } from 'react'
import { CalendarRange, ClipboardList, FileText, History, Mail, Megaphone, Siren } from 'lucide-react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useOpsSearch } from './utils/useOpsSearch.js'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import RequireRole from '../../session/RequireRole.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

const NAV = [
  { label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { label: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { label: 'Schedule', Icon: CalendarRange, to: '/operations/schedule' },
  { label: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'documents' },
  { label: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements' },
]
const WORKSPACE_NAV = [
  { title: 'Intervention reports', Icon: ClipboardList, to: '/operations' },
  { title: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { title: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'approvals' },
  { title: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages', classic: true },
  { title: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements', classic: true },
  { title: 'Schedule', Icon: CalendarRange, to: '/operations/schedule', classic: true },
]

// Classic pages that have no workspace version yet.
const CLASSIC_PAGES = { '/operations/schedule': 'Schedule', '/operations/messages': 'Messages', '/operations/announcements': 'Announcements' }

export default function OperationsLayout() {
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  const { pathname } = useLocation()

  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        {workspace ? (
          <WorkspaceShell title="Operations" label="Operations workspace" homeLabel="PULIS operations" destinations={WORKSPACE_NAV}>
            <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><Outlet /></Suspense>
          </WorkspaceShell>
        ) : (
          <RoleShell nav={NAV} useSearchExtras={useOpsSearch} notice={CLASSIC_PAGES[pathname] && <ClassicBackNotice page={CLASSIC_PAGES[pathname]} home="/operations" />} />
        )}
      </OpsStoreProvider>
    </RequireRole>
  )
}
