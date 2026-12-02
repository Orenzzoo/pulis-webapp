import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import DocumentsPage from './pages/admin/DocumentsPage.jsx'
import RequestsPage from './pages/admin/RequestsPage.jsx'
import OperationsLayout from './pages/operations/OperationsLayout.jsx'
import InterventionsPage from './pages/operations/InterventionsPage.jsx'
import OpsReportsPage from './pages/operations/ReportsPage.jsx'
import PcrLayout from './pages/pcr/PcrLayout.jsx'
import DailyReportPage from './pages/pcr/DailyReportPage.jsx'
import PcrReportsPage from './pages/pcr/ReportsPage.jsx'
import DeptDocumentsPage from './pages/department/DeptDocumentsPage.jsx'
import './components/WorkspaceInteraction.css'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        {/* Requests moved into Documents; this page sends old links there, except in the workspace view */}
        <Route path="requests" element={<RequestsPage />} />
        <Route path="documents" element={<DocumentsPage />} />
      </Route>
      <Route path="/operations" element={<OperationsLayout />}>
        <Route index element={<InterventionsPage />} />
        <Route path="reports" element={<OpsReportsPage />} />
        <Route path="documents" element={<DeptDocumentsPage />} />
      </Route>
      <Route path="/pcr" element={<PcrLayout />}>
        <Route index element={<DailyReportPage />} />
        <Route path="reports" element={<PcrReportsPage />} />
        <Route path="documents" element={<DeptDocumentsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
