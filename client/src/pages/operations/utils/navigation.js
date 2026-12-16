import { CalendarRange, FileText, Inbox, Mail, Megaphone, Siren } from 'lucide-react'

// Operations destinations for the sidebar (grouped as in Concept B) and search. Kept out of the
// layout so tests can check them.
export const NAV = [
  { group: 'Reports', label: 'Interventions', Icon: Siren, to: '/operations', end: true, badge: 'interventions', badgeLabel: 'out now' },
  { group: 'Personnel', label: 'Schedule', Icon: CalendarRange, to: '/operations/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/operations/requests', badge: 'requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements' },
]
