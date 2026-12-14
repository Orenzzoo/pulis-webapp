import { isSupabaseEnabled } from '../../../lib/supabase.js'
import LiveOpsStoreProvider from './LiveOpsStoreProvider.jsx'
import MockOpsStoreProvider from './MockOpsStoreProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory sample interventions.
export default function OpsStoreProvider({ children }) {
  return isSupabaseEnabled
    ? <LiveOpsStoreProvider>{children}</LiveOpsStoreProvider>
    : <MockOpsStoreProvider>{children}</MockOpsStoreProvider>
}
