import { isSupabaseEnabled, supabase } from './supabase.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Best-effort client logger for actions without a server write RPC (sign-in/out, password change,
// document view/download). Never throws so audit logging never blocks the user's click or sign-in.
export function logAuditEvent(action, entityId = null, detail = {}) {
  if (!isSupabaseEnabled || !supabase) return Promise.resolve()
  const safeId = typeof entityId === 'string' && UUID_RE.test(entityId) ? entityId : null
  return Promise.resolve(
    supabase.rpc('log_event', {
      p_action: action,
      p_entity_id: safeId,
      p_detail: detail ?? {},
    }),
  ).catch(() => {})
}
