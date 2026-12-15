import { CalendarRange, ClipboardCheck, FileText, House, Inbox, Mail, Megaphone, ScrollText, Users } from 'lucide-react'

// Admin destinations for the Concept B sidebar and search. Kept out of the layout so tests can
// check them.
export const NAV = [
  { label: 'Home', Icon: House, to: '/admin', end: true },
  { group: 'Personnel', label: 'Attendance', Icon: ClipboardCheck, to: '/admin/attendance' },
  { group: 'Personnel', label: 'Schedule', Icon: CalendarRange, to: '/admin/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/admin/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/admin/requests', badge: 'requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/admin/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/admin/announcements', badge: 'announcements' },
  { group: 'Administration', label: 'Accounts', Icon: Users, to: '/admin/accounts' },
  { group: 'Administration', label: 'Audit log', Icon: ScrollText, to: '/admin/audit-log' },
]
