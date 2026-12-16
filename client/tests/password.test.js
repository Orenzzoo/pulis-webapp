import assert from 'node:assert/strict'
import test from 'node:test'
import { isInvalidCredentialsError, MIN_PASSWORD, validatePasswordChange } from '../src/session/password.js'

test('validatePasswordChange requires current password, 10+ non-space chars, a different value, and matching confirmation', () => {
  const empty = validatePasswordChange({ current: '', next: '', confirm: '' })
  assert.equal(empty.current, 'Enter your current password')
  assert.equal(empty.next, `At least ${MIN_PASSWORD} characters`)
  assert.equal(empty.confirm, false)

  const spacesOnly = validatePasswordChange({
    current: 'OldPass1234!',
    next: '            ',
    confirm: '            ',
  })
  assert.equal(spacesOnly.next, `At least ${MIN_PASSWORD} characters`)

  const same = validatePasswordChange({
    current: 'OldPass1234!',
    next: ' OldPass1234! ',
    confirm: ' OldPass1234! ',
  })
  assert.equal(same.next, 'Must be different from your current password')

  const mismatch = validatePasswordChange({
    current: 'OldPass1234!',
    next: 'NewPass5678!',
    confirm: 'Different5678!',
  })
  assert.equal(mismatch.next, false)
  assert.equal(mismatch.confirm, "Passwords don't match")

  const ok = validatePasswordChange({
    current: 'OldPass1234!',
    next: 'NewPass5678!',
    confirm: 'NewPass5678!',
  })
  assert.deepEqual(ok, { current: false, next: false, confirm: false })

  const padded = validatePasswordChange({
    current: 'OldPass1234!',
    next: ' NewPass5678! ',
    confirm: ' NewPass5678! ',
  })
  assert.equal(padded.next, 'Password cannot start or end with spaces')
})

test('isInvalidCredentialsError recognizes Supabase Auth wrong-password errors only', () => {
  assert.equal(isInvalidCredentialsError({ code: 'invalid_credentials', message: 'Invalid login credentials' }), true)
  assert.equal(isInvalidCredentialsError({ message: 'Invalid login credentials' }), true)
  assert.equal(isInvalidCredentialsError({ message: 'Too many requests' }), false)
  assert.equal(isInvalidCredentialsError(null), false)
})
