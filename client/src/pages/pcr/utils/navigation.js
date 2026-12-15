import { ClipboardList, FileText, History, Inbox, Mail, Megaphone } from 'lucide-react'

// PCR destinations for the Classic top bar and the workspace sidebar.
export const NAV = [
  { label: 'Daily report', Icon: ClipboardList, to: '/pcr', end: true },
  { label: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { label: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'approvals' },
  { label: 'Requests', Icon: Inbox, to: '/pcr/requests', badge: 'requests' },
  { label: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements' },
]

// The Concept B sidebar (RoleShell). Global search reads its Documents and Requests paths.
export const SHELL_NAV = [
  { group: 'Reports', label: 'Daily report', Icon: ClipboardList, to: '/pcr', end: true },
  { group: 'Reports', label: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/pcr/requests', badge: 'requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements' },
]

// Documents, Requests, Messages and Announcements have no workspace page: they open the Concept B
// page (`classic`).
export const WORKSPACE_NAV = [
  { title: 'Daily report', Icon: ClipboardList, to: '/pcr' },
  { title: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { title: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'approvals', classic: true },
  { title: 'Requests', Icon: Inbox, to: '/pcr/requests', badge: 'requests', classic: true },
  { title: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages', classic: true },
  { title: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements', classic: true },
]

// Workspace pages retired into Concept B: `?layout=workspace` on them redirects to Concept B.
export const RETIRED_WORKSPACE_PAGES = ['/pcr/documents', '/pcr/requests']

// Classic pages that have no workspace version, and the notice name shown on them.
export const CLASSIC_PAGES = { '/pcr/documents': 'Documents', '/pcr/requests': 'Requests', '/pcr/messages': 'Messages', '/pcr/announcements': 'Announcements' }
