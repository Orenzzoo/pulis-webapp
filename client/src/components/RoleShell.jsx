import { Suspense, useEffect, useMemo, useState, useTransition } from 'react'
import { matchPath, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import AnnouncementBanner from './AnnouncementBanner.jsx'
import ShellNavigation from './ShellNavigation.jsx'
import TopBar from './TopBar.jsx'
import { useUnreadMessages } from '../messages/useMessages.js'
import { useUnreadAnnouncements } from '../announcements/useAnnouncements.js'
import { useRecords } from '../records/useRecords.js'
import { useActivity } from '../records/useActivity.js'
import { useSession } from '../session/useSession.js'
import { askedOf, isOpen } from '../utils/requests.js'
import { waitingFor } from '../utils/routes.js'
import '../styles/shell.css'

const SIDEBAR_KEY = 'pulis.sidebarCollapsed'
const NO_BADGES = {}
const useNoBadges = () => NO_BADGES

function readCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'true'
  } catch {
    return false
  }
}

function PageLoading({ label }) {
  return (
    <main className="route-loading" role="status" aria-live="polite" aria-busy="true">
      <LoaderCircle size={24} className="route-loading__spin" aria-hidden="true" />
      <span>{label ? `Loading ${label}…` : 'Loading…'}</span>
    </main>
  )
}

// Concept B shell for every role: header, grouped sidebar (a drawer below 1100px) and the page.
// `notice` is the back-to-workspace line that Classic-only pages show when opened from the workspace.
// `useBadgeExtras` adds a role's own sidebar counts (Operations: teams out now), keyed like `badge`.
export default function RoleShell({ nav, useSearchExtras, useBadgeExtras = useNoBadges, notice }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { account } = useSession()
  const { documents, requests } = useRecords()
  const { fresh } = useActivity()
  // Documents: what changed since you looked plus what waits at your stop. Requests have their
  // own page: open requests asked of you, plus requests that changed since you looked.
  const documentsBadge = useMemo(() => {
    const waiting = waitingFor(documents, account.department)
    return new Set([...fresh.filter((item) => item.kind === 'document').map((item) => item.id), ...waiting.map((item) => item.id)]).size
  }, [documents, account.department, fresh])
  const requestsBadge = useMemo(() => {
    const open = askedOf(requests, account.department).filter(isOpen)
    return new Set([...fresh.filter((item) => item.kind === 'request').map((item) => item.id), ...open.map((item) => item.id)]).size
  }, [requests, account.department, fresh])
  const unread = {
    messages: useUnreadMessages(),
    announcements: useUnreadAnnouncements(),
    documents: documentsBadge,
    requests: requestsBadge,
    ...useBadgeExtras(),
  }
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerKey, setDrawerKey] = useState(null)
  const [pending, setPending] = useState(null)
  const [isPending, startTransition] = useTransition()
  const drawerOpen = drawerKey === location.key
  const activePending = isPending ? pending : null
  const active = nav.find(({ to, end }) => to && matchPath({ path: to, end: Boolean(end) }, location.pathname))

  useEffect(() => {
    const desktop = matchMedia('(min-width: 1100px)')
    const closeOnDesktop = (event) => { if (event.matches) setDrawerKey(null) }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem(SIDEBAR_KEY, String(next))
    } catch {
      // Navigation still works when storage is unavailable.
    }
  }

  function navigateTab(to, label) {
    setDrawerKey(null)
    if (location.pathname === to && !location.search) return
    setPending({ to, label })
    startTransition(() => navigate(to))
  }

  return (
    <div className="admin app-shell" data-collapsed={collapsed}>
      <TopBar
        nav={nav}
        useSearchExtras={useSearchExtras}
        page={activePending?.label ?? active?.label}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onToggleSidebar={toggleSidebar}
        onOpenDrawer={() => setDrawerKey(location.key)}
      />
      <div className="shell-body">
        <ShellNavigation
          nav={nav}
          department={account.department}
          unread={unread}
          pendingTo={activePending?.to}
          drawerOpen={drawerOpen}
          onClose={() => setDrawerKey(null)}
          onNavigateTab={navigateTab}
        />
        <div className="shell-content">
          {account.role !== 'Chief' && <AnnouncementBanner />}
          {notice}
          {activePending ? <PageLoading label={activePending.label} /> : (
            <Suspense fallback={<PageLoading />}>
              <Outlet />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  )
}
