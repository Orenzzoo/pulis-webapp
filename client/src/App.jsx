import { Navigate, Route, Routes } from 'react-router-dom'
import Login from './pages/Login.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminDashboard from './pages/admin/AdminDashboard.jsx'
import DocumentsPage from './pages/admin/DocumentsPage.jsx'
import AttendancePage from './pages/admin/AttendancePage.jsx'
import OperationsLayout from './pages/operations/OperationsLayout.jsx'
import InterventionsPage from './pages/operations/InterventionsPage.jsx'
import OpsReportsPage from './pages/operations/ReportsPage.jsx'
import PcrLayout from './pages/pcr/PcrLayout.jsx'
import DailyReportPage from './pages/pcr/DailyReportPage.jsx'
import PcrReportsPage from './pages/pcr/ReportsPage.jsx'
import DeptDocumentsPage from './pages/department/DeptDocumentsPage.jsx'
import MessagesPage from './pages/department/MessagesPage.jsx'
import ChiefLayout from './pages/chief/ChiefLayout.jsx'
import ChiefOverview from './pages/chief/ChiefOverview.jsx'
import ChiefAnnouncementsPage from './pages/chief/ChiefAnnouncementsPage.jsx'
import AnnouncementsPage from './pages/department/AnnouncementsPage.jsx'
import DepartmentLayout from './pages/department/DepartmentLayout.jsx'
import FormsPage from './pages/department/FormsPage.jsx'
import { DEPARTMENT_FORMS } from './pages/department/data/departmentForms.js'
import SchedulePage from './pages/schedule/SchedulePage.jsx'
import { DEPARTMENT_ROLES } from './session/departmentRoles.js'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        {/* Requests moved into Documents; keep old links working */}
        <Route path="requests" element={<Navigate to="/admin/documents?view=requests" replace />} />
        <Route path="documents" element={<DocumentsPage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
      </Route>
      <Route path="/operations" element={<OperationsLayout />}>
        <Route index element={<InterventionsPage />} />
        <Route path="reports" element={<OpsReportsPage />} />
        <Route path="schedule" element={<SchedulePage canEdit />} />
        <Route path="documents" element={<DeptDocumentsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
      </Route>
      <Route path="/pcr" element={<PcrLayout />}>
        <Route index element={<DailyReportPage />} />
        <Route path="reports" element={<PcrReportsPage />} />
        <Route path="documents" element={<DeptDocumentsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="announcements" element={<AnnouncementsPage />} />
      </Route>
      {/* Logistics, Police Clearance, TOC, Inves, HRAU, WCPD: Documents is home; Inves also has Forms */}
      {DEPARTMENT_ROLES.map(({ slug, role }) => (
        <Route key={slug} path={`/${slug}`} element={<DepartmentLayout role={role} base={`/${slug}`} hasForms={slug in DEPARTMENT_FORMS} />}>
          <Route index element={<DeptDocumentsPage />} />
          {DEPARTMENT_FORMS[slug] && <Route path="forms" element={<FormsPage forms={DEPARTMENT_FORMS[slug]} base={`/${slug}`} />} />}
          <Route path="messages" element={<MessagesPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
        </Route>
      ))}
      {/* Chief of Police: the whole station, read-only */}
      <Route path="/chief" element={<ChiefLayout />}>
        <Route index element={<ChiefOverview />} />
        <Route path="documents" element={<DeptDocumentsPage stationWide />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="operations" element={<OpsReportsPage readOnly />} />
        <Route path="pcr" element={<PcrReportsPage readOnly />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="announcements" element={<ChiefAnnouncementsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
