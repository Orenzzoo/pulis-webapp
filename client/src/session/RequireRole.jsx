import { Navigate } from 'react-router-dom'
import { useSession } from './useSession.js'

// Sends signed-out users to the login page and other roles to their own home.
export default function RequireRole({ role, children }) {
  const { account, loading } = useSession()
  if (loading) return null
  if (!account) return <Navigate to="/" replace />
  if (account.role !== role) return <Navigate to={account.home} replace />
  return children
}
