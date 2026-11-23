import { useContext } from 'react'
import { AdminStoreContext } from './context.js'

export function useAdminStore() {
  const store = useContext(AdminStoreContext)
  if (!store) throw new Error('useAdminStore must be used inside <AdminStoreProvider>')
  return store
}
