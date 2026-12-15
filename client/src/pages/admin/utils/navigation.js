import { CalendarRange, ClipboardCheck, FileText, House, Inbox, Mail, Megaphone, ScrollText, Users } from 'lucide-react'

// Admin destinations for the Classic sidebar (grouped as in Concept B) and search. Kept out of the layout
// so tests can check them.
export const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { group: 'Personnel', label: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance' },
  { group: 'Personnel', label: 'Schedule', Icon: CalendarRange, to: '/admin/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/admin/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/admin/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/admin/announcements', badge: 'announcements' },
  { group: 'Administration', label: 'Accounts', Icon: Users, to: '/admin/accounts' },
  { group: 'Administration', label: 'Audit log', Icon: ScrollText, to: '/admin/audit-log' },
]

// Pages with no workspace version open the Concept B page (`classic`). Home has none any more: its
// Workspace version was retired, so it always opens the Concept B Home.
export const WORKSPACE_NAV = [
  { title: 'Home', to: '/admin', Icon: House, classic: true },
  { title: 'Requests', to: '/admin/requests', Icon: Inbox },
  { title: 'Documents', to: '/admin/documents', Icon: FileText, badge: 'approvals' },
  { title: 'Messages', to: '/admin/messages', Icon: Mail, badge: 'messages', classic: true },
  { title: 'Announcements', to: '/admin/announcements', Icon: Megaphone, badge: 'announcements', classic: true },
  { title: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance', classic: true },
  { title: 'Schedule', Icon: CalendarRange, to: '/admin/schedule', classic: true },
  { title: 'Accounts', Icon: Users, to: '/admin/accounts', classic: true },
  { title: 'Audit Log', Icon: ScrollText, to: '/admin/audit-log', classic: true },
]

// Admin pages whose Workspace version was retired: `?layout=workspace` on them redirects to Concept B.
export const RETIRED_WORKSPACE_PAGES = ['/admin']

// The Workspace page the Classic back notice returns to, now that Home has no Workspace version.
export const WORKSPACE_HOME = '/admin/requests'

// Classic pages that have no workspace version yet, and the name the back notice shows.
export const CLASSIC_PAGES = {
  '/admin/audit-log': 'Audit Log',
  '/admin/accounts': 'Accounts',
  '/admin/schedule': 'Schedule',
  '/admin/attendance': 'Attendance',
  '/admin/messages': 'Messages',
  '/admin/announcements': 'Announcements',
}
