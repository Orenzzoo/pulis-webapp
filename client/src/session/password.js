export const MIN_PASSWORD = 10 // matches the Tech Design rule

// What is wrong with a new password, in the order it is reported: too short, the same as the
// current one, or leading or trailing spaces (Supabase keeps them, so the user couldn't type the
// password back reliably). Null when it's fine. Each form words these its own way.
export function newPasswordProblem(next = '', current = '') {
  const trimmed = next.trim()
  if (trimmed.length < MIN_PASSWORD) return 'short'
  if (current && trimmed === current) return 'same'
  if (next !== trimmed) return 'spaces'
  return null
}

const NEXT_MESSAGES = {
  short: `At least ${MIN_PASSWORD} characters`,
  same: 'Must be different from your current password',
  spaces: 'Password cannot start or end with spaces',
}

export function validatePasswordChange({ current = '', next = '', confirm = '' }) {
  const problem = newPasswordProblem(next, current)
  return {
    current: !current && 'Enter your current password',
    next: problem ? NEXT_MESSAGES[problem] : false,
    confirm: confirm !== next && "Passwords don't match",
  }
}

export function isInvalidCredentialsError(error) {
  if (!error) return false
  if (error.code === 'invalid_credentials') return true
  const msg = typeof error.message === 'string' ? error.message : ''
  return /invalid login credentials/i.test(msg)
}
