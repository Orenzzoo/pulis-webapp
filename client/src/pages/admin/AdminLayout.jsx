import { Outlet } from 'react-router-dom'
import AdminStoreProvider from './store/AdminStoreProvider.jsx'
import TopBar from './components/TopBar.jsx'
import './Admin.css'

export default function AdminLayout() {
  return (
    <AdminStoreProvider>
      <div className="admin">
        <TopBar />
        <Outlet />
      </div>
    </AdminStoreProvider>
  )
}
