import { isSupabaseEnabled } from '../lib/supabase.js'
import LiveScheduleProvider from './LiveScheduleProvider.jsx'
import MockScheduleProvider from './MockScheduleProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory sample schedules.
export default function ScheduleProvider({ children }) {
  return isSupabaseEnabled
    ? <LiveScheduleProvider>{children}</LiveScheduleProvider>
    : <MockScheduleProvider>{children}</MockScheduleProvider>
}
