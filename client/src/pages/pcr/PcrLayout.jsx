import { Outlet } from 'react-router-dom'
import { ClipboardList, FileText, History, Mail, Megaphone } from 'lucide-react'
import PcrStoreProvider from './store/PcrStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import { usePcrSearch } from './utils/usePcrSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, buttons, forms, modal) still live with the admin pages.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

const NAV = [
  { label: 'Daily report', Icon: ClipboardList, to: '/pcr', end: true },
  { label: 'Submitted reports', Icon: History, to: '/pcr/reports' },
  { label: 'Documents', Icon: FileText, to: '/pcr/documents', badge: 'documents' },
  { label: 'Messages', Icon: Mail, to: '/pcr/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/pcr/announcements', badge: 'announcements' },
]

export default function PcrLayout() {
  return (
    <RequireRole role="PCR">
      <PcrStoreProvider>
        <div className="admin">
          <TopBar nav={NAV} useSearchExtras={usePcrSearch} />
          <Outlet />
        </div>
      </PcrStoreProvider>
    </RequireRole>
  )
}
