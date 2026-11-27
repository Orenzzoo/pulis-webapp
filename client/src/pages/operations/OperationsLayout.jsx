import { Outlet } from 'react-router-dom'
import OpsStoreProvider from './store/OpsStoreProvider.jsx'
import RequireRole from '../../session/RequireRole.jsx'
// Base styles (top bar, cards, buttons, forms, modal, status pills) still live with the admin
// pages. Move them to src/styles/ when they get split up.
import '../admin/Admin.css'
import '../admin/Requests.css'
import '../admin/Documents.css'

export default function OperationsLayout() {
  return (
    <RequireRole role="Operations">
      <OpsStoreProvider>
        <Outlet />
      </OpsStoreProvider>
    </RequireRole>
  )
}
