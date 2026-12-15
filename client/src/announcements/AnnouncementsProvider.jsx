import { isSupabaseEnabled } from '../lib/supabase.js'
import LiveAnnouncementsProvider from './LiveAnnouncementsProvider.jsx'
import MockAnnouncementsProvider from './MockAnnouncementsProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory sample announcements.
export default function AnnouncementsProvider({ children }) {
  return isSupabaseEnabled
    ? <LiveAnnouncementsProvider>{children}</LiveAnnouncementsProvider>
    : <MockAnnouncementsProvider>{children}</MockAnnouncementsProvider>
}
