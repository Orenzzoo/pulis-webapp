import { Outlet } from 'react-router-dom'
import { CalendarRange, ClipboardList, FileText, LayoutDashboard, Mail, Megaphone, ScrollText, Siren } from 'lucide-react'
import AdminStoreProvider from '../admin/store/AdminStoreProvider.jsx'
import OpsStoreProvider from '../operations/store/OpsStoreProvider.jsx'
import PcrStoreProvider from '../pcr/store/PcrStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import { useChiefSearch } from './utils/useChiefSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, tables, report pages) live with the admin pages for now.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

const NAV = [
  { label: 'Overview', Icon: LayoutDashboard, to: '/chief', end: true },
  { label: 'Documents', Icon: FileText, to: '/chief/documents', badge: 'documents' },
  { label: 'Schedule', Icon: CalendarRange, to: '/chief/schedule' },
  { label: 'Operations', Icon: Siren, to: '/chief/operations' },
  { label: 'PCR', Icon: ClipboardList, to: '/chief/pcr' },
  { label: 'Messages', Icon: Mail, to: '/chief/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/chief/announcements' },
  { label: 'Audit log', Icon: ScrollText, to: '/chief/audit-log' },
]

// Chief of Police: sees the whole station, read-only. Reads the same stores the departments
// use (mock data until the API), so every number matches what Admin, Operations and PCR see.
export default function ChiefLayout() {
  return (
    <RequireRole role="Chief">
      <AdminStoreProvider>
        <OpsStoreProvider>
          <PcrStoreProvider>
            <div className="admin">
              <TopBar nav={NAV} useSearchExtras={useChiefSearch} />
              <Outlet />
            </div>
          </PcrStoreProvider>
        </OpsStoreProvider>
      </AdminStoreProvider>
    </RequireRole>
  )
}
