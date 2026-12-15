import { runLocked } from './actionLocks.js'

// One password change at a time per signed-in account. The lock lives outside the dialog
// (utils/actionLocks.js), so closing it with Escape or the close button, or switching to another
// tab, while a change is still running doesn't let a second one start when it reopens.
export const passwordLockKey = (account) => `password:${account?.id ?? account?.username ?? 'me'}`

// Resolves to { ok }, { ok: false, error } (the provider's message, kept for the reopened form)
// or { ok: false, skipped: true } while another change is running. Never throws.
export function changePasswordOnce(key, onChangePassword, current, next) {
  return runLocked(key, 'password', () => onChangePassword(current, next))
}

// What the form says once the change went through. The mock only checks the fields.
export function passwordSavedText(isLiveAuth) {
  return isLiveAuth ? 'Password changed.' : 'Demo password check passed. Sign-in stays the same.'
}
