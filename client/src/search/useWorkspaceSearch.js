import { useMemo } from 'react'
import { useSearchItems } from './useSearchItems.js'

// The workspace's destinations use `title`; the shared search reads `label`.
export function searchNav(destinations) {
  return destinations.map(({ title, to }) => ({ label: title, to }))
}

// Search items for a workspace shell: the same ones the Classic top bar searches, built from the
// workspace's own destinations. `useExtras` is the role's hook for personnel, forms and reports.
// `enabled` is false while the box is idle, so nothing is built until someone searches.
export function useWorkspaceSearchItems(destinations, useExtras, enabled = true) {
  const nav = useMemo(() => searchNav(destinations), [destinations])
  const common = useSearchItems(nav, enabled)
  const extras = useExtras()
  return useMemo(() => [...common, ...extras], [common, extras])
}
