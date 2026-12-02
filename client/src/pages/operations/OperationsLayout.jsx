import { Outlet } from 'react-router-dom'
import { FileText, History, Mail, Siren } from 'lucide-react'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import TopBar from '../../components/TopBar.jsx'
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
  { label: 'Documents', Icon: FileText, to: '/operations/documents' },
  { label: 'Messages', Icon: Mail },
]

export default function OperationsLayout() {
  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        <div className="admin">
          <TopBar nav={NAV} />
          <Outlet />
        </div>
      </OpsStoreProvider>
    </RequireRole>
  )
}
