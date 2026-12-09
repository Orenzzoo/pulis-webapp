import { useMemo } from 'react'
import { Outlet } from 'react-router-dom'
import { FileText, Mail, Megaphone } from 'lucide-react'
import TopBar from '../../components/TopBar.jsx'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, tables, detail panel, modal) still live with the admin pages.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'

// One layout for every department that only uses the shared pages so far (Logistics, Police
// Clearance, TOC, Inves, HRAU, WCPD). `role` and `base` come from departmentRoles.js.
export default function DepartmentLayout({ role, base }) {
  const nav = useMemo(
    () => [
      { label: 'Documents', Icon: FileText, to: base, end: true, badge: 'approvals' },
      { label: 'Messages', Icon: Mail, to: `${base}/messages`, badge: 'messages' },
      { label: 'Announcements', Icon: Megaphone, to: `${base}/announcements`, badge: 'announcements' },
    ],
    [base],
  )
  return (
    <RequireRole role={role}>
      <div className="admin">
        <TopBar nav={nav} />
        <Outlet />
      </div>
    </RequireRole>
  )
}
