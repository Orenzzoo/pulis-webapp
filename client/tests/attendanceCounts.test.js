import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countByStatus, NOT_MARKED } from '../src/pages/admin/utils/attendance.js'

const people = [
  { id: 'a', status: 'on-duty' },
  { id: 'b', status: 'on-duty' },
  { id: 'c', status: 'awol' },
  { id: 'd', status: 'absent' },
  { id: 'e', status: NOT_MARKED },
  { id: 'f', status: NOT_MARKED },
  { id: 'g', status: 'something-new' },
]

test('every status is counted, not marked included, and the counts add up to the roster', () => {
  const counts = countByStatus(people)
  assert.equal(counts['on-duty'], 2)
  assert.equal(counts.awol, 1)
  assert.equal(counts.absent, 1)
  assert.equal(counts['on-leave'], 0)
  assert.equal(counts[NOT_MARKED], 3) // two unmarked, plus a status we do not know
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), people.length)
})

test('an empty roster counts zero everywhere', () => {
  assert.ok(Object.values(countByStatus([])).every((n) => n === 0))
})
