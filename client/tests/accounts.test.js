import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ACCOUNTS } from '../src/pages/admin/data/mockAccounts.js'
import { PERSONNEL, SHIFTS } from '../src/pages/admin/data/mockAdmin.js'
import { adminReducer } from '../src/pages/admin/store/reducer.js'
import {
  buildAccountCounts,
  buildUsernameSet,
  matchesAccountSearch,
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
