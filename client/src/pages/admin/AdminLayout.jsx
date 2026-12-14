import { Suspense } from 'react'
import { CalendarRange, ClipboardCheck, FileText, House, Inbox, LayoutGrid, Mail, Megaphone, ScrollText, Users } from 'lucide-react'
import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useAdminSearch } from './utils/useAdminSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Admin.css'

const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { label: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance' },
  { label: 'Schedule', Icon: CalendarRange, to: '/admin/schedule' },
  { label: 'Documents', Icon: FileText, to: '/admin/documents', badge: 'documents' },
  { label: 'Messages', Icon: Mail, to: '/admin/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/admin/announcements', badge: 'announcements' },
  { label: 'Accounts', Icon: Users, to: '/admin/accounts' },
  { label: 'Audit log', Icon: ScrollText, to: '/admin/audit-log' },
]

const WORKSPACE_NAV = [
  { title: 'Overview', to: '/admin', Icon: LayoutGrid },
  { title: 'Requests', to: '/admin/requests', Icon: Inbox },
  { title: 'Documents', to: '/admin/documents', Icon: FileText, badge: 'approvals' },
  { title: 'Messages', to: '/admin/messages', Icon: Mail, badge: 'messages', classic: true },
  { title: 'Announcements', to: '/admin/announcements', Icon: Megaphone, badge: 'announcements', classic: true },
  { title: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance', classic: true },
  { title: 'Schedule', Icon: CalendarRange, to: '/admin/schedule', classic: true },
  { title: 'Accounts', Icon: Users, to: '/admin/accounts', classic: true },
  { title: 'Audit Log', Icon: ScrollText, to: '/admin/audit-log', classic: true },
]

// Classic pages that have no workspace version yet.
const CLASSIC_PAGES = { '/admin/audit-log': 'Audit Log', '/admin/accounts': 'Accounts', '/admin/schedule': 'Schedule', '/admin/attendance': 'Attendance', '/admin/messages': 'Messages', '/admin/announcements': 'Announcements' }

export default function AdminLayout() {
  const [params] = useSearchParams()
  const preview = usesWorkspace(params)
  const { pathname } = useLocation()

  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        {preview ? (
          <WorkspaceShell title="Administration" label="Admin workspace" homeLabel="PULIS overview" destinations={WORKSPACE_NAV}>
            <Suspense fallback={<div className="route-loading" role="status">Loading…</div>}><Outlet /></Suspense>
          </WorkspaceShell>
        ) : (
          <RoleShell nav={NAV} useSearchExtras={useAdminSearch} notice={CLASSIC_PAGES[pathname] && <ClassicBackNotice page={CLASSIC_PAGES[pathname]} home="/admin" />} />
        )}
      </AdminStoreProvider>
    </RequireRole>
  )
}
