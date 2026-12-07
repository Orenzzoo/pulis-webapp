import { useMemo } from 'react'
import { usePcrStore } from '../store/usePcrStore.js'
import { pcrReportItems } from '../../../utils/search.js'

// PCR can also search its daily activity reports.
export function usePcrSearch() {
  const { reports } = usePcrStore()
  return useMemo(() => pcrReportItems(reports, '/pcr/reports', 'Submitted reports'), [reports])
}
