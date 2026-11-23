import { useContext } from 'react'
import { OpsStoreContext } from './context.js'

export function useOpsStore() {
  const store = useContext(OpsStoreContext)
  if (!store) throw new Error('useOpsStore must be used inside <OpsStoreProvider>')
  return store
}
