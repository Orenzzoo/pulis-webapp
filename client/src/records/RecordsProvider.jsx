import { isSupabaseEnabled } from '../lib/supabase.js'
import LiveRecordsProvider from './LiveRecordsProvider.jsx'
import MockRecordsProvider from './MockRecordsProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory mock data, so the app still
// runs for anyone without the keys (and in CI).
export default function RecordsProvider({ children }) {
  return isSupabaseEnabled
    ? <LiveRecordsProvider>{children}</LiveRecordsProvider>
    : <MockRecordsProvider>{children}</MockRecordsProvider>
}
