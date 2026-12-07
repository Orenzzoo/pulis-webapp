import { useMemo } from 'react'
import { useAdminStore } from '../store/useAdminStore.js'
import { formItems, personnelItems } from '../../../utils/search.js'

// Admin can also search personnel (opens them on Attendance) and the fillable forms.
export function useAdminSearch() {
  const { personnel, shifts, formTemplates } = useAdminStore()
  return useMemo(
    () => [...personnelItems(personnel, shifts, '/admin/attendance'), ...formItems(formTemplates, '/admin/documents')],
    [personnel, shifts, formTemplates],
  )
}
