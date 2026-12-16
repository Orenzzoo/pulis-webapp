import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ACCOUNTS } from '../src/pages/admin/data/mockAccounts.js'
import { PERSONNEL, SHIFTS } from '../src/pages/admin/data/mockAdmin.js'
import { dbRoleForDepartment, mapAccountHistoryRows, mapAccountRow } from '../src/pages/admin/store/mapAccountRow.js'
import { adminReducer } from '../src/pages/admin/store/reducer.js'
import { mapProfileRow } from '../src/session/profileMap.js'
import {
  ACCOUNT_DEPARTMENTS,
  buildAccountCounts,
  buildUsernameSet,
  generateTempPassword,
  matchesAccountSearch,
  MIN_TEMP_PASSWORD,
  sortAccounts,
  suggestUsername,
  validateAccountForm,
} from '../src/pages/admin/utils/accounts.js'

test('seeded active accounts align 1:1 with Home active personnel', () => {
  const active = ACCOUNTS.filter((a) => a.status === 'active')
  assert.equal(active.length, PERSONNEL.length)
  assert.ok(ACCOUNTS.every((a) => a.email && a.mobile))
})

test('suggestUsername avoids duplicates', () => {
  const existing = [{ username: 'm.santos' }, { username: 'm.santos2' }]
  assert.equal(suggestUsername('Maria', 'Santos', existing), 'm.santos3')
})

test('generateTempPassword creates strong 12+ char passwords with mixed character classes', () => {
  const seen = new Set()
  for (let i = 0; i < 20; i++) {
    const pw = generateTempPassword()
    assert.ok(pw.length >= MIN_TEMP_PASSWORD)
    assert.match(pw, /[A-Z]/)
    assert.match(pw, /[a-z]/)
    assert.match(pw, /[0-9]/)
    assert.match(pw, /[!@#$%&*]/)
    seen.add(pw)
  }
  assert.equal(seen.size, 20)
})

test('validateAccountForm requires separate email and phone plus valid fields', () => {
  const missing = validateAccountForm({
    firstName: 'Maria',
    lastName: 'Santos',
    department: 'Operations Dept',
    username: 'm.santos',
    password: 'Pulis1234!Ph',
    email: '',
    mobile: '',
  })
  assert.ok(missing.email)
  assert.ok(missing.mobile)

  const ok = validateAccountForm({
    firstName: 'Maria',
    lastName: 'Santos',
    department: 'Operations Dept',
    username: 'm.santos',
    password: 'Pulis1234!Ph',
    email: 'm.santos@pulis.local',
    mobile: '09171234567',
  })
  assert.equal(Object.values(ok).some(Boolean), false)
})

test('sortAccounts supports A-Z and Z-A', () => {
  const list = [
    { firstName: 'Ana', lastName: 'Reyes' },
    { firstName: 'Ben', lastName: 'Aquino' },
    { firstName: 'Carlo', lastName: 'Santos' },
  ]
  assert.deepEqual(sortAccounts(list, 'az').map((a) => a.lastName), ['Aquino', 'Reyes', 'Santos'])
  assert.deepEqual(sortAccounts(list, 'za').map((a) => a.lastName), ['Santos', 'Reyes', 'Aquino'])
})

test('matchesAccountSearch searches name, username, ID and department', () => {
  const acc = ACCOUNTS[0]
  assert.ok(matchesAccountSearch(acc, 'admin.staff'))
  assert.ok(matchesAccountSearch(acc, acc.personnelId))
  assert.ok(matchesAccountSearch(acc, 'Admin Dept'))
  assert.ok(!matchesAccountSearch(acc, 'nonexistent-xyz'))
})

test('creating and toggling accounts keeps Home personnel count in sync and protects self', () => {
  const initial = { shifts: SHIFTS, personnel: [...PERSONNEL], accounts: [...ACCOUNTS] }
  const created = {
    id: 'U-099',
    personnelId: 'P-1099',
    username: 'm.villanueva',
    rank: 'Pat',
    firstName: 'Marco',
    lastName: 'Villanueva',
    email: 'm.villanueva@pulis.local',
    mobile: '09171234599',
    department: 'Operations Dept',
    role: 'Operations',
    status: 'active',
    mustReset: true,
    isSelf: false,
    lastLogin: "Hasn't signed in yet",
    createdAt: 'Today',
    history: [{ action: 'Account created', by: 'Tester', at: 'Today' }],
  }

  const afterCreate = adminReducer(initial, { type: 'account/create', account: created })
  assert.equal(afterCreate.accounts.length, initial.accounts.length + 1)
  assert.equal(afterCreate.personnel.length, initial.personnel.length + 1)

  const afterDisable = adminReducer(afterCreate, {
    type: 'account/toggle-status',
    id: 'U-099',
    by: 'Tester',
    at: 'Today',
  })
  assert.equal(afterDisable.accounts[0].status, 'inactive')
  assert.equal(afterDisable.personnel.length, initial.personnel.length)

  // Cannot disable own Admin account
  const selfId = initial.accounts.find((a) => a.isSelf).id
  const afterSelf = adminReducer(afterDisable, {
    type: 'account/toggle-status',
    id: selfId,
    by: 'Tester',
    at: 'Today',
  })
  assert.equal(afterSelf.accounts.find((a) => a.id === selfId).status, 'active')
})

test('buildAccountCounts computes department, rank, and status counts in one pass', () => {
  const sample = [
    { id: 'U-1', rank: 'PSSg', department: 'Admin Dept', status: 'active' },
    { id: 'U-2', rank: 'PSSg', department: 'Operations Dept', status: 'active' },
    { id: 'U-3', rank: 'PCpl', department: 'Operations Dept', status: 'inactive' },
  ]
  const res = buildAccountCounts(sample, { rankFilter: 'PSSg', deptFilter: 'Operations Dept' })
  assert.equal(res.allDeptCount, 2)
  assert.equal(res.deptCounts['Admin Dept'], 1)
  assert.equal(res.deptCounts['Operations Dept'], 1)
  assert.equal(res.rankCounts.PSSg, 1)
  assert.equal(res.rankCounts.PCpl, 1)
  assert.deepEqual(res.tabCounts, { all: 1, active: 1, inactive: 0 })
  assert.equal(res.scoped.length, 1)

  const set = buildUsernameSet([{ id: 'U-1', username: 'Admin.Staff' }, { id: 'U-2', username: 'ops.staff' }], 'U-1')
  assert.equal(set.has('admin.staff'), false)
  assert.equal(set.has('ops.staff'), true)
})

test('mapAccountRow normalizes live public.profiles rows and marks isSelf / mustReset', () => {
  const row = {
    id: 'uuid-1',
    username: 'p.santos',
    rank: 'PSSg',
    first_name: 'Pedro',
    last_name: 'Santos',
    email: 'p.santos@pulis.local',
    mobile: '09171234567',
    role: 'police_clearance',
    is_active: true,
    must_reset: true,
    last_login_at: null,
    created_at: '2026-12-10T04:00:00.000Z',
    department_id: 'dept-1',
    personnel_id: 'pers-1',
    departments: { name: 'Police Clearance Dept' },
    personnel: { badge_no: 'P-1042' },
  }

  const mapped = mapAccountRow(row, 'uuid-1')
  assert.equal(mapped.id, 'uuid-1')
  assert.equal(mapped.personnelId, 'P-1042')
  assert.equal(mapped.role, 'Police Clearance')
  assert.equal(mapped.department, 'Police Clearance Dept')
  assert.equal(mapped.status, 'active')
  assert.equal(mapped.mustReset, true)
  assert.equal(mapped.isSelf, true)
  assert.equal(mapped.lastLogin, "Hasn't signed in yet")
  assert.equal(mapped.history.length, 1)

  const disabled = mapAccountRow({ ...row, id: 'uuid-2', is_active: false, must_reset: false }, 'uuid-1')
  assert.equal(disabled.status, 'inactive')
  assert.equal(disabled.isSelf, false)
  assert.equal(disabled.mustReset, false)
})

test('dbRoleForDepartment maps every UI department to a valid profiles.role code', () => {
  const validCodes = new Set([
    'admin', 'pcr', 'logistics', 'police_clearance', 'toc',
    'inves', 'hrau', 'wcpd', 'operations', 'chief', 'sysadmin',
  ])
  for (const dept of ACCOUNT_DEPARTMENTS) {
    assert.ok(validCodes.has(dbRoleForDepartment(dept.name)), `unexpected role for ${dept.name}`)
  }
  assert.throws(() => dbRoleForDepartment('Unknown Dept'), /Unknown department/)
  assert.throws(() => dbRoleForDepartment(''), /Unknown department/)
  const profile = mapProfileRow({ id: 'u-9', username: 'new.user', role: 'inves', must_reset: true, departments: { name: 'Inves Dept' } })
  assert.equal(profile.mustReset, true)
  assert.equal(profile.home, '/inves')
})

test('mapAccountHistoryRows maps audit rows oldest-first and keeps Account created baseline only when absent', () => {
  const seeded = mapAccountHistoryRows([], { createdAt: 'Dec 10, 2026' })
  assert.equal(seeded.length, 1)
  assert.equal(seeded[0].action, 'Account created')
  assert.equal(seeded[0].by, 'System')
  assert.equal(seeded[0].at, 'Dec 10, 2026')

  const seededWithActivity = mapAccountHistoryRows(
    [
      {
        id: 'a-2',
        user_id: 'u-self',
        action: 'auth.password_changed',
        created_at: '2026-12-15T10:00:00.000Z',
        profiles: { rank: 'PSSg', first_name: 'Pedro', last_name: 'Santos', username: 'p.santos' },
      },
      {
        id: 'a-1',
        user_id: 'u-admin',
        action: 'account.password_reset',
        created_at: '2026-12-14T08:00:00.000Z',
        profiles: { rank: 'PLt', first_name: 'Ana', last_name: 'Cruz', username: 'admin.staff' },
      },
    ],
    { createdAt: 'Dec 10, 2026' },
  )
  assert.deepEqual(
    seededWithActivity.map((h) => [h.action, h.by]),
    [
      ['Account created', 'System'],
      ['Reset account password', 'PLt Ana Cruz'],
      ['Changed password', 'PSSg Pedro Santos'],
    ],
  )

  const createdViaEdge = mapAccountHistoryRows(
    [
      {
        id: 'a-3',
        user_id: 'u-admin',
        action: 'account.created',
        created_at: '2026-12-12T08:00:00.000Z',
        profiles: { rank: 'PLt', first_name: 'Ana', last_name: 'Cruz', username: 'admin.staff' },
      },
    ],
    { createdAt: 'Dec 12, 2026' },
  )
  assert.equal(createdViaEdge.length, 1)
  assert.equal(createdViaEdge[0].action, 'Created account')
  assert.equal(createdViaEdge[0].by, 'PLt Ana Cruz')
})
