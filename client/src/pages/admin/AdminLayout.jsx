import { Outlet, useSearchParams } from 'react-router-dom'
import { FileText, House, Inbox, LayoutGrid, Mail, Megaphone } from 'lucide-react'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import RequireRole from '../../session/RequireRole.jsx'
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
  { title: 'Documents', to: '/admin/documents', Icon: FileText },
]

export default function AdminLayout() {
  const [params] = useSearchParams()
  const preview = usesWorkspace(params)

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
            <Outlet />
          </div>
        )}
      </AdminStoreProvider>
    </RequireRole>
  )
}
