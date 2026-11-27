import { Navigate, useSearchParams } from 'react-router-dom'
import { useSession } from './useSession.js'
import { usesWorkspace, workspaceDestination } from '../utils/workspaceNavigation.js'

// Sends signed-out users to the login page and other roles to their own home.
export default function RequireRole({ role, children }) {
  const { account } = useSession()
  const [params] = useSearchParams()
  const workspace = usesWorkspace(params)
  if (!account) return <Navigate to={workspaceDestination('/', workspace)} replace />
  if (account.role !== role) return <Navigate to={workspaceDestination(account.home, workspace)} replace />
  return children
}
