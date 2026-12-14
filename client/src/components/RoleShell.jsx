import { Suspense, useCallback, useState, useTransition } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import TopBar from './TopBar.jsx'

function PageLoading({ label }) {
  return (
    <main className="route-loading" role="status" aria-live="polite" aria-busy="true">
      <LoaderCircle size={24} className="route-loading__spin" aria-hidden="true" />
      <span>{label ? `Loading ${label}…` : 'Loading…'}</span>
    </main>
  )
}

// Shared layout shell for every role: keeps TopBar mounted, moves the active tab highlight
// immediately on click, and replaces the main content area with a centered loading screen
// while a lazy-loaded page chunk is fetched.
export default function RoleShell({ nav, useSearchExtras, notice }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [pending, setPending] = useState(null)
  const [isPending, startTransition] = useTransition()

  const navigateTab = useCallback((to, label) => {
    if (location.pathname === to && !location.search) return
    setPending({ to, label })
    startTransition(() => {
      navigate(to)
    })
  }, [location.pathname, location.search, navigate])

  const activePending = isPending ? pending : null

  return (
    <div className="admin">
      <TopBar
        nav={nav}
        useSearchExtras={useSearchExtras}
        pendingTo={activePending?.to ?? null}
        onNavigateTab={navigateTab}
      />
      {notice}
      {activePending ? (
        <PageLoading label={activePending.label} />
      ) : (
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      )}
    </div>
  )
}
