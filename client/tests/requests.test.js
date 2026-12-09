import { test } from 'node:test'
import assert from 'node:assert/strict'
import { askedOf, byUrgency, sentBy } from '../src/utils/requests.js'

const reqs = [
  { id: 'R1', department: 'Inves Dept', to: 'Admin Dept', status: 'released', due: '2026-12-01', createdAt: '2026-11-30' },
  { id: 'R2', department: 'Admin Dept', to: 'HRAU Dept', status: 'pending', due: '2026-12-12', createdAt: '2026-12-09' },
  { id: 'R3', department: 'HRAU Dept', to: 'Admin Dept', status: 'pending', due: '2026-12-10', createdAt: '2026-12-08' },
]

test('a department sees what it was asked for and what it sent, apart', () => {
  assert.deepEqual(askedOf(reqs, 'Admin Dept').map((r) => r.id), ['R1', 'R3'])
  assert.deepEqual(sentBy(reqs, 'Admin Dept').map((r) => r.id), ['R2'])
  assert.deepEqual(askedOf(reqs, 'HRAU Dept').map((r) => r.id), ['R2'])
})

test('open requests come first, soonest needed first', () => {
  assert.deepEqual([...reqs].sort(byUrgency).map((r) => r.id), ['R3', 'R2', 'R1'])
})
