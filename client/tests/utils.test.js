import assert from 'node:assert/strict'
import { test } from 'node:test'
import { blankValues, trimValues } from '../src/pages/admin/utils/forms.js'
import { dateInputToIso, isOverdue } from '../src/utils/date.js'
import { canDecline, docSteps, fmtSize } from '../src/utils/documents.js'
import { isOpen, matchesSearch } from '../src/utils/requests.js'

process.env.TZ = 'Asia/Manila'

test('only open requests can be overdue', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T12:00:00+08:00') })
  const past = '2026-12-01T00:00:00.000Z'
  assert.ok(isOverdue({ status: 'pending', due: past }))
  assert.ok(!isOverdue({ status: 'released', due: past }))
  assert.ok(!isOverdue({ status: 'pending', due: '2026-12-10T00:00:00.000Z' }))
})

test('a date input means 5 PM local time', () => {
  assert.equal(dateInputToIso('2026-11-23'), '2026-11-23T09:00:00.000Z')
})

test('request search and open state', () => {
  const request = { id: 'REQ-1', title: 'Service record', department: 'HRAU Dept', requester: 'Sample', status: 'pending' }
  assert.ok(matchesSearch(request, 'hrau'))
  assert.ok(!matchesSearch(request, 'logistics'))
  assert.ok(isOpen(request))
  assert.ok(!isOpen({ status: 'declined' }))
})

test('documents can only be declined before approval', () => {
  assert.ok(canDecline({ status: 'in_review' }))
  assert.ok(canDecline({ status: 'validating' }))
  assert.ok(!canDecline({ status: 'approved' }))
  assert.ok(!canDecline({ status: 'released' }))
})

test('the tracker shows where a document is', () => {
  const states = (status) => docSteps({ status }).map((s) => s.state)
  assert.deepEqual(states('in_review'), ['current', 'todo', 'todo', 'todo'])
  assert.deepEqual(states('approved'), ['done', 'done', 'done', 'todo'])
  assert.deepEqual(states('declined'), ['done', 'done', 'failed', 'todo'])
  assert.equal(docSteps({ status: 'declined' })[2].label, 'Declined')
})

test('file sizes are readable', () => {
  assert.equal(fmtSize(500), '500 B')
  assert.equal(fmtSize(2048), '2 KB')
  assert.equal(fmtSize(3 * 1024 * 1024), '3.0 MB')
})

test('fill-in forms start blank and are trimmed on the way out', () => {
  const template = {
    fields: [
      { type: 'heading' },
      { key: 'date', today: true },
      { key: 'rank', default: 'Pat' },
      { key: 'rows', type: 'table', rows: 2, columns: [{ key: 'item' }], defaults: [{ item: 'First' }] },
    ],
  }
  assert.deepEqual(blankValues(template, '2026-12-03'), {
    date: '2026-12-03',
    rank: 'Pat',
    rows: [{ item: 'First' }, { item: '' }],
  })
  assert.deepEqual(trimValues({ name: ' a ', rows: [{ item: ' b ' }] }), { name: 'a', rows: [{ item: 'b' }] })
})
