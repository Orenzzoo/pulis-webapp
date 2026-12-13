import { CalendarRange, ClipboardCheck, FileText, House, Mail, Megaphone, ScrollText, Users } from 'lucide-react'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useAdminSearch } from './utils/useAdminSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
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

export default function AdminLayout() {
  return (
    <RequireRole role="Admin">
      <AdminStoreProvider>
        <RoleShell nav={NAV} useSearchExtras={useAdminSearch} />
      </AdminStoreProvider>
    </RequireRole>
  )
}
