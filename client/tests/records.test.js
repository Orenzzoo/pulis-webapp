import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recordsReducer } from '../src/records/reducer.js'

const request = (status) => ({ id: 'REQ-1', status, history: [] })
const state = (status) => ({ requests: [request(status)], documents: [] })
const run = (from, action) => recordsReducer(state(from), { id: 'REQ-1', by: 'Tester', ...action }).requests[0]

test('starting a pending request records who did it', () => {
  const r = run('pending', { type: 'request/start' })
  assert.equal(r.status, 'in_progress')
  assert.equal(r.history.length, 1)
  assert.equal(r.history[0].by, 'Tester')
})

test('releasing with a document links it', () => {
  const r = run('in_progress', { type: 'request/release', documentId: 'DOC-9' })
  assert.equal(r.status, 'released')
  assert.equal(r.documentId, 'DOC-9')
  assert.equal(r.releasedPhysically, false)
  assert.equal(r.history[0].action, 'Released with DOC-9')
})

test('releasing without a document counts as a physical release', () => {
  const r = run('pending', { type: 'request/release' })
  assert.equal(r.releasedPhysically, true)
  assert.equal(r.history[0].action, 'Released physically')
})

test('declining keeps the reason', () => {
  const r = run('pending', { type: 'request/decline', reason: 'Wrong department' })
  assert.equal(r.status, 'declined')
  assert.equal(r.declineReason, 'Wrong department')
})

test('a closed request cannot be started, released or declined again', () => {
  for (const status of ['released', 'declined']) {
    for (const type of ['request/start', 'request/release', 'request/decline']) {
      assert.deepEqual(run(status, { type, reason: 'x' }), request(status), `${type} on ${status}`)
    }
  }
})

test('moving a document along adds history and updates its timestamp', () => {
  const before = { requests: [], documents: [{ id: 'DOC-1', status: 'in_review', history: [] }] }
  const after = recordsReducer(before, {
    type: 'document/status',
    id: 'DOC-1',
    status: 'validating',
    note: 'Started validation',
    by: 'Tester',
  }).documents[0]
  assert.equal(after.status, 'validating')
  assert.equal(after.history[0].action, 'Started validation')
  assert.equal(after.updatedAt, after.history[0].at)
  assert.equal(before.documents[0].history.length, 0, 'the old state is not mutated')
})

test('new documents and requests go to the top of the list', () => {
  const start = { requests: [{ id: 'old' }], documents: [{ id: 'old' }] }
  assert.equal(recordsReducer(start, { type: 'request/create', request: { id: 'new' } }).requests[0].id, 'new')
  assert.equal(recordsReducer(start, { type: 'document/add', document: { id: 'new' } }).documents[0].id, 'new')
})
