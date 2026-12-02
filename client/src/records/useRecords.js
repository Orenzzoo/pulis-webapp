import { useContext } from 'react'
import { RecordsContext } from './context.js'

export function useRecords() {
  const records = useContext(RecordsContext)
  if (!records) throw new Error('useRecords must be used inside <RecordsProvider>')
  return records
}
