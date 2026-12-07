import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

// Null when .env is not configured yet (CI or teammates working offline) so stores can fall back to mock data.
export const supabase = url && anonKey ? createClient(url, anonKey) : null
export const isSupabaseEnabled = Boolean(supabase)
