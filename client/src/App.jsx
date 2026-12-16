import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Login from './pages/Login.jsx'
import { DEPARTMENT_FORMS } from './pages/department/data/departmentForms.js'
import { DEPARTMENT_ROLES } from './session/departmentRoles.js'
import './components/WorkspaceInteraction.css'

// Route-level code splitting keeps initial RAM and JS parse time small on lower-spec station PCs:
// each role only loads the layouts and pages it visits.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'))
const RequestsPage = lazy(() => import('./pages/admin/RequestsPage.jsx'))
const DocumentsPage = lazy(() => import('./pages/admin/DocumentsPage.jsx'))
const AccountsPage = lazy(() => import('./pages/admin/AccountsPage.jsx'))
const AttendancePage = lazy(() => import('./pages/admin/AttendancePage.jsx'))
const OperationsLayout = lazy(() => import('./pages/operations/OperationsLayout.jsx'))
const InterventionsModule = lazy(() => import('./pages/operations/InterventionsModule.jsx'))
const PcrLayout = lazy(() => import('./pages/pcr/PcrLayout.jsx'))
const DailyReportPage = lazy(() => import('./pages/pcr/DailyReportPage.jsx'))
const PcrReportsPage = lazy(() => import('./pages/pcr/ReportsPage.jsx'))
const DeptDocumentsPage = lazy(() => import('./pages/department/DeptDocumentsPage.jsx'))
const RequestsModule = lazy(() => import('./components/records/RequestsModule.jsx'))
const MessagesPage = lazy(() => import('./pages/department/MessagesPage.jsx'))
const AnnouncementsPage = lazy(() => import('./pages/department/AnnouncementsPage.jsx'))
const DepartmentLayout = lazy(() => import('./pages/department/DepartmentLayout.jsx'))
const FormsPage = lazy(() => import('./pages/department/FormsPage.jsx'))
const SchedulePage = lazy(() => import('./pages/schedule/SchedulePage.jsx'))
const AuditLogPage = lazy(() => import('./pages/audit/AuditLogPage.jsx'))
const ChiefLayout = lazy(() => import('./pages/chief/ChiefLayout.jsx'))
const ChiefOverview = lazy(() => import('./pages/chief/ChiefOverview.jsx'))
const ChiefAnnouncementsPage = lazy(() => import('./pages/chief/ChiefAnnouncementsPage.jsx'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div className="route-loading" role="status" aria-live="polite">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="requests" element={<RequestsPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="attendance" element={<AttendancePage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
            <Route path="accounts" element={<AccountsPage />} />
            <Route path="audit-log" element={<AuditLogPage />} />
          </Route>
          <Route path="/operations" element={<OperationsLayout />}>
            <Route index element={<InterventionsModule />} />
            {/* Old Submitted reports links: OperationsLayout redirects them to Interventions. */}
            <Route path="reports" element={null} />
            <Route path="schedule" element={<SchedulePage canEdit />} />
            <Route path="requests" element={<RequestsModule />} />
            <Route path="documents" element={<DeptDocumentsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
          </Route>
          <Route path="/pcr" element={<PcrLayout />}>
            <Route index element={<DailyReportPage />} />
            <Route path="reports" element={<PcrReportsPage />} />
            <Route path="requests" element={<RequestsModule />} />
            <Route path="documents" element={<DeptDocumentsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="announcements" element={<AnnouncementsPage />} />
          </Route>
          {/* Logistics, Police Clearance, TOC, Inves, HRAU, WCPD: Documents is home, Requests beside it; Inves also has Forms */}
          {DEPARTMENT_ROLES.map(({ slug, role }) => (
            <Route key={slug} path={`/${slug}`} element={<DepartmentLayout role={role} base={`/${slug}`} hasForms={slug in DEPARTMENT_FORMS} />}>
              <Route index element={<DeptDocumentsPage />} />
              <Route path="requests" element={<RequestsModule />} />
              {DEPARTMENT_FORMS[slug] && <Route path="forms" element={<FormsPage forms={DEPARTMENT_FORMS[slug]} base={`/${slug}`} />} />}
              <Route path="messages" element={<MessagesPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
            </Route>
          ))}
          {/* Chief of Police: the whole station, read-only */}
          <Route path="/chief" element={<ChiefLayout />}>
            <Route index element={<ChiefOverview />} />
            <Route path="requests" element={<RequestsModule />} />
            <Route path="documents" element={<DeptDocumentsPage stationWide />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="operations" element={<InterventionsModule readOnly />} />
            <Route path="pcr" element={<PcrReportsPage readOnly />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="announcements" element={<ChiefAnnouncementsPage />} />
            <Route path="audit-log" element={<AuditLogPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}
