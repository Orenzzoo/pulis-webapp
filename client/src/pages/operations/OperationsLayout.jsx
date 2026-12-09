import { Outlet } from 'react-router-dom'
import { CalendarRange, FileText, History, Mail, Megaphone, Siren } from 'lucide-react'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
import { useOpsSearch } from './utils/useOpsSearch.js'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'
import '../../styles/report-page.css'

const NAV = [
  { label: 'Intervention report', Icon: Siren, to: '/operations', end: true },
  { label: 'Submitted reports', Icon: History, to: '/operations/reports' },
  { label: 'Schedule', Icon: CalendarRange, to: '/operations/schedule' },
  { label: 'Documents', Icon: FileText, to: '/operations/documents', badge: 'documents' },
  { label: 'Messages', Icon: Mail, to: '/operations/messages', badge: 'messages' },
  { label: 'Announcements', Icon: Megaphone, to: '/operations/announcements', badge: 'announcements' },
]

export default function OperationsLayout() {
  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        <div className="admin">
          <TopBar nav={NAV} useSearchExtras={useOpsSearch} />
          <Outlet />
        </div>
      </OpsStoreProvider>
    </RequireRole>
  )
}
