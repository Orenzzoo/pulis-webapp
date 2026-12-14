import { Navigate, useSearchParams } from 'react-router-dom'
import { useSession } from './useSession.js'
import { usesWorkspace, workspaceDestination } from '../utils/workspaceNavigation.js'

// Sends signed-out users (or accounts that still must change their temporary password) to login,
// and sends other roles to their own home. Both redirects keep the workspace view if it was asked for.
export default function RequireRole({ role, children }) {
  const { account, loading } = useSession()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  if (loading) return null
  if (!account || account.mustReset) return <Navigate to={workspaceDestination('/', workspace)} replace />
  if (account.role !== role) return <Navigate to={workspaceDestination(account.home, workspace)} replace />
  return children
}
