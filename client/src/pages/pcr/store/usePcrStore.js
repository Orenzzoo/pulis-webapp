import { useContext } from 'react'
import { PcrStoreContext } from './context.js'

export function usePcrStore() {
  const store = useContext(PcrStoreContext)
  if (!store) throw new Error('usePcrStore must be used inside <PcrStoreProvider>')
  return store
}
