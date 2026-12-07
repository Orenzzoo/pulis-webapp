import assert from 'node:assert/strict'
import { test } from 'node:test'
import { departmentRows } from '../src/pages/chief/utils/overview.js'

const past = new Date(2020, 0, 1).toISOString()
const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

test('one row per department with open, overdue and in-review counts', () => {
  const requests = [
    { department: 'A', status: 'pending', due: past },
    { department: 'A', status: 'in_progress', due: future },
    { department: 'A', status: 'released', due: past },
    { department: 'B', status: 'pending', due: future },
  ]
  const documents = [
    { department: 'B', status: 'in_review', createdAt: '2026-12-01T00:00:00Z', title: 'Old' },
    { department: 'B', status: 'released', createdAt: '2026-12-03T00:00:00Z', title: 'New' },
  ]
  const rows = departmentRows(['C', 'B', 'A'], requests, documents)
  assert.deepEqual(rows.map((r) => r.dept), ['A', 'B', 'C']) // overdue first, then busiest
  assert.deepEqual([rows[0].openRequests, rows[0].overdue, rows[0].inReview], [2, 1, 0])
  assert.equal(rows[1].inReview, 1)
  assert.equal(rows[1].lastUpload.title, 'New')
  assert.equal(rows[2].lastUpload, null)
})
