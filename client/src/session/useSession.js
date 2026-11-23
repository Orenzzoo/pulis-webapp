import { useContext } from 'react'
import { SessionContext } from './context.js'

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside <SessionProvider>')
  return session
}
