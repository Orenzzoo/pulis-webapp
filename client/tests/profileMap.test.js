import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSelfProfilePatch, mapProfileRow, toAuthEmail } from '../src/session/profileMap.js'

test('bare usernames expand to @pulis.local while full emails pass through', () => {
  assert.equal(toAuthEmail('ops.staff'), 'ops.staff@pulis.local')
  assert.equal(toAuthEmail('  Admin.Staff '), 'admin.staff@pulis.local')
  assert.equal(toAuthEmail('chief@pulis.local'), 'chief@pulis.local')
  assert.equal(toAuthEmail('   '), '')
})

test('profile rows map to the account shape used by routes and layouts', () => {
  const account = mapProfileRow({
    id: 'uuid-1',
    username: 'clearance.staff',
    rank: 'NUP',
    first_name: 'Joy',
    last_name: 'Rivera',
    email: 'clearance.staff@pulis.local',
    mobile: '09171234506',
    role: 'police_clearance',
    department_id: 'dept-1',
    departments: { name: 'Police Clearance Dept' },
    must_reset: true,
  })

  assert.deepEqual(account, {
    id: 'uuid-1',
    username: 'clearance.staff',
    rank: 'NUP',
    firstName: 'Joy',
    lastName: 'Rivera',
    email: 'clearance.staff@pulis.local',
    mobile: '09171234506',
    department: 'Police Clearance Dept',
    departmentId: 'dept-1',
    role: 'Police Clearance',
    dbRole: 'police_clearance',
    home: '/clearance',
    mustReset: true,
  })
})

test('buildSelfProfilePatch keeps editable profile fields and omits locked columns like username and role', () => {
  const patch = buildSelfProfilePatch({
    rank: 'PSSg',
    firstName: 'Mark',
    lastName: 'Santos',
    username: 'spoofed.user',
    role: 'sysadmin',
    departmentId: 'dept-other',
    isActive: false,
    email: 'mark@pulis.local',
    mobile: '09171234567',
  })

  assert.deepEqual(patch, {
    rank: 'PSSg',
    first_name: 'Mark',
    last_name: 'Santos',
    email: 'mark@pulis.local',
    mobile: '09171234567',
  })
  assert.equal('username' in patch, false)
  assert.equal('role' in patch, false)
  assert.deepEqual(buildSelfProfilePatch({ username: 'only.locked' }), {})
})

test('mapProfileRow fails closed (returns null) for unknown or missing role codes', () => {
  assert.equal(mapProfileRow({ id: 'u-x', username: 'mystery', role: 'unknown_role' }), null)
  assert.equal(mapProfileRow({ id: 'u-y', username: 'no.role', role: '' }), null)
  assert.equal(mapProfileRow({ id: 'u-z', username: 'null.role', role: null }), null)
})
