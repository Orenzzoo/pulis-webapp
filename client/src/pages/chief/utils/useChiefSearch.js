import { useMemo } from 'react'
import { useOpsStore } from '../../operations/store/useOpsStore.js'
import { usePcrStore } from '../../pcr/store/usePcrStore.js'
import { interventionItems, pcrReportItems } from '../../../utils/search.js'

// The Chief can also search Operations' and PCR's submitted reports (read-only pages).
export function useChiefSearch() {
  const { interventions } = useOpsStore()
  const { reports } = usePcrStore()
  return useMemo(
    () => [...interventionItems(interventions, '/chief/operations', 'Operations'), ...pcrReportItems(reports, '/chief/pcr', 'PCR')],
    [interventions, reports],
  )
}
