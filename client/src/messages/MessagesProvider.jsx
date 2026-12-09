import { isSupabaseEnabled } from '../lib/supabase.js'
import LiveMessagesProvider from './LiveMessagesProvider.jsx'
import MockMessagesProvider from './MockMessagesProvider.jsx'

// Supabase when client/.env has its keys; otherwise the in-memory sample conversations.
export default function MessagesProvider({ children }) {
  return isSupabaseEnabled
    ? <LiveMessagesProvider>{children}</LiveMessagesProvider>
    : <MockMessagesProvider>{children}</MockMessagesProvider>
}
