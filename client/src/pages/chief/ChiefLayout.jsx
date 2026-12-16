import { CalendarRange, ClipboardList, FileText, Inbox, LayoutDashboard, Mail, Megaphone, ScrollText, Siren } from 'lucide-react'
import AdminStoreProvider from '../admin/store/AdminStoreProvider.jsx'
import OpsStoreProvider from '../operations/store/OpsStoreProvider.jsx'
import PcrStoreProvider from '../pcr/store/PcrStoreProvider.jsx'
import RoleShell from '../../components/RoleShell.jsx'
import { useChiefSearch } from './utils/useChiefSearch.js'
import { useOpsBadges } from '../operations/utils/useOpsBadges.js'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, tables, report pages) live with the admin pages for now.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

const NAV = [
  { label: 'Overview', Icon: LayoutDashboard, to: '/chief', end: true },
  { group: 'Station', label: 'Operations', Icon: Siren, to: '/chief/operations', badge: 'interventions', badgeLabel: 'out now' },
  { group: 'Station', label: 'PCR', Icon: ClipboardList, to: '/chief/pcr' },
  { group: 'Station', label: 'Schedule', Icon: CalendarRange, to: '/chief/schedule' },
  { group: 'Records & communication', label: 'Documents', Icon: FileText, to: '/chief/documents', badge: 'documents' },
  { group: 'Records & communication', label: 'Requests', Icon: Inbox, to: '/chief/requests' },
  { group: 'Records & communication', label: 'Messages', Icon: Mail, to: '/chief/messages', badge: 'messages' },
  { group: 'Records & communication', label: 'Announcements', Icon: Megaphone, to: '/chief/announcements' },
  { group: 'Oversight', label: 'Audit log', Icon: ScrollText, to: '/chief/audit-log' },
]

// Chief of Police: sees the whole station, read-only. Reads the same stores the departments
// use (mock data until the API), so every number matches what Admin, Operations and PCR see.
export default function ChiefLayout() {
  return (
    <RequireRole role="Chief">
      <AdminStoreProvider>
        <OpsStoreProvider>
          <PcrStoreProvider>
            <RoleShell nav={NAV} useSearchExtras={useChiefSearch} useBadgeExtras={useOpsBadges} />
          </PcrStoreProvider>
        </OpsStoreProvider>
      </AdminStoreProvider>
    </RequireRole>
  )
}
