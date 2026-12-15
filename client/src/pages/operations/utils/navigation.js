import { CalendarRange, ClipboardList, FileText, History, Inbox, Mail, Megaphone, Siren } from 'lucide-react'

// Operations destinations for the Classic sidebar (grouped as in Concept B) and search. Kept out of the
// layout so tests can check them.
export const NAV = [
  { group: 'Reports', label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { group: 'Reports', label: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { group: 'Personnel', label: 'Schedule', Icon: CalendarRange, to: '/operations/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/operations/requests', badge: 'requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements' },
]

// Pages with no workspace version open the Concept B page (`classic`), which shows a way back.
export const WORKSPACE_NAV = [
  { title: 'Intervention reports', Icon: ClipboardList, to: '/operations' },
  { title: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { title: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'approvals', classic: true },
  { title: 'Requests', Icon: Inbox, to: '/operations/requests', classic: true },
  { title: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages', classic: true },
  { title: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements', classic: true },
  { title: 'Schedule', Icon: CalendarRange, to: '/operations/schedule', classic: true },
]

// Workspace pages retired into Concept B: `?layout=workspace` on them redirects to Concept B.
export const RETIRED_WORKSPACE_PAGES = ['/operations/documents', '/operations/requests']

// Classic pages that have no workspace version, and the name the back notice shows.
export const CLASSIC_PAGES = { '/operations/documents': 'Documents', '/operations/requests': 'Requests', '/operations/schedule': 'Schedule', '/operations/messages': 'Messages', '/operations/announcements': 'Announcements' }
