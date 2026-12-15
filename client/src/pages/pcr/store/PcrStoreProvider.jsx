import { isSupabaseEnabled } from '../../../lib/supabase.js'
import LivePcrStoreProvider from './LivePcrStoreProvider.jsx'
import MockPcrStoreProvider from './MockPcrStoreProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory sample PCR reports.
export default function PcrStoreProvider({ children }) {
  return isSupabaseEnabled
    ? <LivePcrStoreProvider>{children}</LivePcrStoreProvider>
    : <MockPcrStoreProvider>{children}</MockPcrStoreProvider>
}
