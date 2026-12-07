import assert from 'node:assert/strict'
import { test } from 'node:test'
import { needsAttention, onShiftAt } from '../src/pages/admin/utils/attention.js'

// isOverdue reads the real clock, so every date here is relative to now.
const NOW = new Date()
const endOfToday = () => {
  const d = new Date(NOW)
  d.setHours(23, 59, 59, 0)
  return d.toISOString()
}
const at = (days) => new Date(NOW.getTime() + days * 24 * 60 * 60 * 1000).toISOString()
const req = (id, due, extra = {}) => ({ id, due, status: 'pending', urgent: false, ...extra })

test('most urgent first: overdue, AWOL, due today, other issues, later requests', () => {
  const requests = [
    req('later', at(3)),
    req('today', endOfToday()),
    req('overdue', at(-2)),
    req('done', at(-2), { status: 'released' }),
  ]
  const issues = [{ id: 'leave', type: 'Leave' }, { id: 'awol', type: 'AWOL' }]
  const order = needsAttention(requests, issues, NOW).map((r) => r.item.id)
  assert.deepEqual(order, ['overdue', 'awol', 'today', 'leave', 'later'])
})

test('urgent requests rank with today, and closed requests are left out', () => {
  const rows = needsAttention([req('u', at(5), { urgent: true }), req('x', at(1), { status: 'declined' })], [], NOW)
  assert.deepEqual(rows.map((r) => [r.item.id, r.rank]), [['u', 2]])
})

test('on shift now includes overnight shifts after midnight', () => {
  const shifts = [{ name: 'Day', start: 6, end: 14 }, { name: 'Night', start: 22, end: 6 }]
  assert.deepEqual(onShiftAt(shifts, 9).map((s) => s.name), ['Day'])
  assert.deepEqual(onShiftAt(shifts, 3).map((s) => s.name), ['Night'])
  assert.deepEqual(onShiftAt(shifts, 23).map((s) => s.name), ['Night'])
})
