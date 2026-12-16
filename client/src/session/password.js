export const MIN_PASSWORD = 10 // matches the Tech Design rule

export function validatePasswordChange({ current = '', next = '', confirm = '' }) {
  const trimmedNext = next.trim()
  return {
    current: !current && 'Enter your current password',
    next:
      (trimmedNext.length < MIN_PASSWORD && `At least ${MIN_PASSWORD} characters`) ||
      (trimmedNext === current && 'Must be different from your current password') ||
      (next !== trimmedNext && 'Password cannot start or end with spaces'),
    confirm: confirm !== next && "Passwords don't match",
  }
}

export function isInvalidCredentialsError(error) {
  if (!error) return false
  if (error.code === 'invalid_credentials') return true
  const msg = typeof error.message === 'string' ? error.message : ''
  return /invalid login credentials/i.test(msg)
}
