import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import RequestsPage from './pages/admin/RequestsPage.jsx'
import DocumentsPage from './pages/admin/DocumentsPage.jsx'
import OperationsLayout from './pages/operations/OperationsLayout.jsx'
import InterventionsPage from './pages/operations/InterventionsPage.jsx'
import './components/WorkspaceInteraction.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="requests" element={<RequestsPage />} />
        <Route path="documents" element={<DocumentsPage />} />
      </Route>
      <Route path="/operations" element={<OperationsLayout />}>
        <Route index element={<InterventionsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
