import { Navigate } from 'react-router-dom'
import { useSession } from './useSession.js'

// Sends signed-out users (or accounts that still must change their temporary password) to login,
// and sends other roles to their own home.
export default function RequireRole({ role, children }) {
  const { account, loading } = useSession()
  if (loading) return null
  if (!account || account.mustReset) return <Navigate to="/" replace />
  if (account.role !== role) return <Navigate to={account.home} replace />
  return children
}
