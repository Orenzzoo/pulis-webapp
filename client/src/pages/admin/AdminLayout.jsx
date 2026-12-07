import { Outlet, useLocation, useSearchParams } from 'react-router-dom'
import { FileText, House, Inbox, LayoutGrid, Mail, Megaphone } from 'lucide-react'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import RequireRole from '../../session/RequireRole.jsx'
import { ClassicBackNotice } from '../../components/WorkspaceNavigation.jsx'
import WorkspaceShell from '../../components/WorkspaceShell.jsx'
import { usesWorkspace } from '../../utils/workspaceNavigation.js'
import './Admin.css'

const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { label: 'Documents', Icon: FileText, to: '/admin/documents', badge: 'approvals' },
  { label: 'Messages', Icon: Mail, to: '/admin/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/admin/announcements', badge: 'announcements' },
]

const WORKSPACE_NAV = [
  { title: 'Overview', to: '/admin', Icon: LayoutGrid },
  { title: 'Requests', to: '/admin/requests', Icon: Inbox },
  { title: 'Documents', to: '/admin/documents', Icon: FileText, badge: 'approvals' },
  { title: 'Messages', to: '/admin/messages', Icon: Mail, badge: 'messages', classic: true },
  { title: 'Announcements', to: '/admin/announcements', Icon: Megaphone, badge: 'announcements', classic: true },
]

// Classic pages that have no workspace version yet.
const CLASSIC_PAGES = { '/admin/messages': 'Messages', '/admin/announcements': 'Announcements' }

export default function AdminLayout() {
  const [params] = useSearchParams()
  const preview = usesWorkspace(params)
  const { pathname } = useLocation()

  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        {preview ? (
          <WorkspaceShell title="Administration" label="Admin workspace" homeLabel="PULIS overview" destinations={WORKSPACE_NAV}>
            <Outlet />
          </WorkspaceShell>
        ) : (
          <div className="admin">
            <TopBar nav={NAV} />
            {CLASSIC_PAGES[pathname] && <ClassicBackNotice page={CLASSIC_PAGES[pathname]} home="/admin" />}
            <Outlet />
          </div>
        )}
      </AdminStoreProvider>
    </RequireRole>
  )
}
