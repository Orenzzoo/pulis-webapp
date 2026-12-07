import assert from 'node:assert/strict'
import test from 'node:test'
import { mapProfileRow, toAuthEmail } from '../src/session/profileMap.js'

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
