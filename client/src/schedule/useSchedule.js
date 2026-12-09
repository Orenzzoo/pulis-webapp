import { useContext } from 'react'
import { ScheduleContext } from './context.js'

export function useSchedule() {
  return useContext(ScheduleContext)
}
