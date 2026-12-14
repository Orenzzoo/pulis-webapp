import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activityLabel, docOrigin, followed, isNew, newItems, partyOf, receivedBy } from '../src/utils/activity.js'

const h = (at, by, action) => ({ at, by, action })
const seen = { since: '2026-12-09T00:00:00Z', items: { 'REQ-2': '2026-12-09T05:00:00Z' } }

const docs = [
  { id: 'DOC-1', title: 'Own upload', department: 'HRAU Dept', uploadedBy: 'PEMS Aquino', history: [h('2026-12-09T01:00:00Z', 'PEMS Aquino', 'Uploaded'), h('2026-12-09T02:00:00Z', 'PSSg Admin', 'Approved')] },
  { id: 'DOC-2', title: 'Released to us', department: 'Admin Dept', uploadedBy: 'PSSg Admin', history: [h('2026-12-09T03:00:00Z', 'PSSg Admin', 'Uploaded and released for REQ-1')] },
  { id: 'DOC-3', title: 'Shared in chat', department: 'Inves Dept', uploadedBy: 'PCpt Soriano', history: [h('2026-12-08T03:00:00Z', 'PCpt Soriano', 'Uploaded'), h('2026-12-08T04:00:00Z', 'PCpt Soriano', 'Shared with HRAU Dept in Messages')] },
  { id: 'DOC-4', title: 'Not ours', department: 'WCPD Dept', uploadedBy: 'PCpl Santos', history: [h('2026-12-09T03:00:00Z', 'PCpl Santos', 'Uploaded')] },
]
const reqs = [
  { id: 'REQ-1', title: 'Service record', department: 'HRAU Dept', to: 'Admin Dept', documentId: 'DOC-2', history: [h('2026-12-09T01:00:00Z', 'PEMS Aquino', 'Sent request'), h('2026-12-09T03:00:00Z', 'PSSg Admin', 'Released with DOC-2')] },
  { id: 'REQ-2', title: 'Blotter', department: 'WCPD Dept', to: 'HRAU Dept', history: [h('2026-12-09T04:00:00Z', 'PCpl Santos', 'Sent request')] },
  { id: 'REQ-3', title: 'Roster', department: 'Inves Dept', to: 'HRAU Dept', history: [h('2026-12-09T06:00:00Z', 'PCpt Soriano', 'Sent request')] },
]

test('new means someone else acted after you last looked', () => {
  const last = (item) => item.history.at(-1)
  assert.equal(isNew('DOC-1', last(docs[0]), seen, 'PEMS Aquino'), true) // Admin approved our upload
  assert.equal(isNew('DOC-1', last(docs[0]), seen, 'PSSg Admin'), false) // we did it ourselves
  assert.equal(isNew('DOC-3', last(docs[2]), seen, 'PEMS Aquino'), false) // before our first visit
  assert.equal(isNew('REQ-2', last(reqs[1]), seen, 'PEMS Aquino'), false) // opened after it arrived
})

test('documents say where they came from', () => {
  assert.equal(docOrigin(docs[0], 'HRAU Dept', reqs).how, 'Uploaded by PEMS Aquino')
  assert.deepEqual(docOrigin(docs[1], 'HRAU Dept', reqs), { dept: 'Admin Dept', how: 'Released for REQ-1' })
  assert.deepEqual(docOrigin(docs[2], 'HRAU Dept', reqs), { dept: 'Inves Dept', how: 'Shared in Messages by PCpt Soriano' })
  assert.deepEqual(receivedBy(docs, reqs, 'HRAU Dept').map((d) => d.id), ['DOC-2', 'DOC-3'])
})

test('a department follows its uploads, what it received and its requests', () => {
  assert.deepEqual(followed(docs, reqs, 'HRAU Dept').map((f) => [f.id, f.view]), [
    ['DOC-1', ''], ['DOC-2', 'received'], ['DOC-3', 'received'], ['REQ-1', 'requests'], ['REQ-2', 'asked'], ['REQ-3', 'asked'],
  ])
  const fresh = newItems(docs, reqs, 'HRAU Dept', seen, 'PEMS Aquino')
  assert.deepEqual(fresh.map((f) => [f.id, activityLabel(f.last), partyOf(f, 'HRAU Dept')]), [
    ['REQ-3', 'New request', 'Inves Dept'],
    ['DOC-2', 'Released to you', 'Admin Dept'],
    ['REQ-1', 'Released with DOC-2', 'Admin Dept'],
    ['DOC-1', 'Approved', 'Admin Dept'],
  ])
})

test('a memo the Chief issued counts as received and says who issued it', () => {
  const memo = {
    id: 'DOC-9', title: 'Holiday visibility', department: 'Office of the Chief', uploadedBy: 'PCol Station Chief',
    recipients: [{ dept: 'HRAU Dept', acknowledgedAt: '', acknowledgedBy: '' }, { dept: 'WCPD Dept', acknowledgedAt: '2026-12-09T07:00:00Z', acknowledgedBy: 'PCpl Torres' }],
    history: [h('2026-12-09T06:00:00Z', 'PCol Station Chief', 'Issued to HRAU Dept, WCPD Dept'), h('2026-12-09T07:00:00Z', 'PCpl Torres', 'Acknowledged by WCPD Dept')],
  }
  const all = [...docs, memo]
  assert.ok(receivedBy(all, reqs, 'HRAU Dept').some((d) => d.id === 'DOC-9'))
  assert.ok(!receivedBy(all, reqs, 'Inves Dept').some((d) => d.id === 'DOC-9'))
  assert.deepEqual(docOrigin(memo, 'HRAU Dept', reqs), { dept: 'Office of the Chief', how: 'Issued by PCol Station Chief' })
  assert.equal(activityLabel(memo.history[0]), 'Issued to you')
  // The Chief follows its memo to see acknowledgements arrive.
  const chief = followed(all, reqs, 'Office of the Chief').find((f) => f.id === 'DOC-9')
  assert.equal(chief.view, 'issued')
  assert.equal(partyOf(chief, 'Office of the Chief'), 'WCPD Dept')
})
