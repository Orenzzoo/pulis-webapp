import { useMemo } from 'react'
import { useOpsStore } from '../store/useOpsStore.js'
import { interventionItems } from '../../../utils/search.js'

// Operations can also search its intervention reports.
export function useOpsSearch() {
  const { interventions } = useOpsStore()
  return useMemo(() => interventionItems(interventions, '/operations/reports', 'Submitted reports'), [interventions])
}
