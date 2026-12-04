import { Outlet } from 'react-router-dom'
import { FileText, House, Mail, Megaphone } from 'lucide-react'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import RequireRole from '../../session/RequireRole.jsx'
import './Admin.css'

const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { label: 'Documents', Icon: FileText, to: '/admin/documents', badge: 'approvals' },
  { label: 'Messages', Icon: Mail, to: '/admin/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/admin/announcements', badge: 'announcements' },
]

export default function AdminLayout() {
  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        <div className="admin">
          <TopBar nav={NAV} />
          <Outlet />
        </div>
      </AdminStoreProvider>
    </RequireRole>
  )
}
