import { ClipboardList, FileText, History, Mail, Megaphone } from 'lucide-react'

// PCR destinations for the Classic top bar and the workspace sidebar.
export const NAV = [
  { label: 'Daily report', Icon: ClipboardList, to: '/pcr', end: true },
  { label: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { label: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'approvals' },
  { label: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements' },
]

// Messages and Announcements have no workspace page yet: they open the Classic page (`classic`).
export const WORKSPACE_NAV = [
  { title: 'Daily report', Icon: ClipboardList, to: '/pcr' },
  { title: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { title: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'approvals' },
  { title: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages', classic: true },
  { title: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements', classic: true },
]

// Classic pages that have no workspace version yet, and the notice name shown on them.
export const CLASSIC_PAGES = { '/pcr/messages': 'Messages', '/pcr/announcements': 'Announcements' }
