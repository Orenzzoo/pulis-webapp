import { ClipboardList, FileText, History, Inbox, Mail, Megaphone } from 'lucide-react'

// The PCR sidebar (Concept B RoleShell). Global search lists these pages and reads the Documents and
// Requests paths from it. Old Classic and Workspace links are redirected by PcrLayout (pcrView.js).
export const SHELL_NAV = [
  { group: 'Reports', label: 'Daily report', Icon: ClipboardList, to: '/pcr', end: true },
  { group: 'Reports', label: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/pcr/requests', badge: 'requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements' },
]
