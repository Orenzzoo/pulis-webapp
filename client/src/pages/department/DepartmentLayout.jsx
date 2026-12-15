import { useMemo } from 'react'
import { FilePen, FileText, Inbox, Mail, Megaphone } from 'lucide-react'
import RoleShell from '../../components/RoleShell.jsx'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, tables, detail panel, modal) still live with the admin pages.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'

// One layout for every department that only uses the shared pages so far (Logistics, Police
// Clearance, TOC, Inves, HRAU, WCPD). `role` and `base` come from departmentRoles.js; `hasForms`
// adds a Forms tab for departments listed in data/departmentForms.js.
export default function DepartmentLayout({ role, base, hasForms = false }) {
  const nav = useMemo(
    () => [
      { group: 'Records & communication', label: 'Documents', Icon: FileText, to: base, end: true, badge: 'documents' },
      { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: `${base}/requests`, badge: 'requests' },
      ...(hasForms ? [{ group: 'Records & communication', label: 'Forms', Icon: FilePen, to: `${base}/forms` }] : []),
      { group: 'Records & communication', label: 'Messages', Icon: Mail, to: `${base}/messages`, badge: 'messages' },
      { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: `${base}/announcements`, badge: 'announcements' },
    ],
    [base, hasForms],
  )
  return (
    <RequireRole role={role}>
      <RoleShell nav={nav} />
    </RequireRole>
  )
}
