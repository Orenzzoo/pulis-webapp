import { CalendarRange, ClipboardList, FileText, History, Mail, Megaphone, Siren } from 'lucide-react'

// Operations destinations for the Classic sidebar (grouped as in Concept B) and search. Kept out of the
// layout so tests can check them.
export const NAV = [
  { group: 'Reports', label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { group: 'Reports', label: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { group: 'Personnel', label: 'Schedule', Icon: CalendarRange, to: '/operations/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements' },
]

// Pages with no workspace version yet open the Classic page (`classic`), which shows a way back.
export const WORKSPACE_NAV = [
  { title: 'Intervention reports', Icon: ClipboardList, to: '/operations' },
  { title: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { title: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'approvals' },
  { title: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages', classic: true },
  { title: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements', classic: true },
  { title: 'Schedule', Icon: CalendarRange, to: '/operations/schedule', classic: true },
]

// Classic pages that have no workspace version yet.
export const CLASSIC_PAGES = { '/operations/schedule': 'Schedule', '/operations/messages': 'Messages', '/operations/announcements': 'Announcements' }
