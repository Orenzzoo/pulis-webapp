import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  approveStop, currentStop, isWaitingFor, makeRoute, markPrinted, previewSteps, resend, returnToSender, routeProgress,
  routeSteps, waitingFor,
} from '../src/utils/routes.js'

const doc = (depts) => ({ id: 'D1', status: 'on_route', history: [], route: makeRoute(depts), declineReason: '' })

test('a new path waits on its first stop', () => {
  const d = doc(['A', 'B', 'C'])
  assert.equal(currentStop(d).dept, 'A')
  assert.equal(isWaitingFor(d, 'A'), true)
  assert.equal(isWaitingFor(d, 'B'), false)
  assert.equal(routeProgress(d), 'Step 1 of 3 · at A')
})

test('approving moves to the next stop; the last approval sends it back ready to print', () => {
  let d = doc(['A', 'B'])
  d = approveStop(d, 'A', 'Ana', 't1')
  assert.equal(currentStop(d).dept, 'B')
  assert.equal(d.route.stops[0].by, 'Ana')
  d = approveStop(d, 'B', 'Ben', 't2')
  assert.equal(d.status, 'ready')
  assert.equal(currentStop(d), null)
  assert.equal(routeProgress(d), 'All 2 approved')
  d = markPrinted(d, 'Sam', 't3')
  assert.equal(d.status, 'printed')
})

test('only the current stop can approve or return', () => {
  const d = doc(['A', 'B'])
  assert.equal(approveStop(d, 'B', 'x', 't'), d)
  assert.equal(returnToSender(d, 'B', 'x', 't', 'no'), d)
})

test('returning goes back to the sender with the reason; resending starts from the top', () => {
  let d = approveStop(doc(['A', 'B', 'C']), 'A', 'Ana', 't1')
  d = returnToSender(d, 'B', 'Ben', 't2', 'Missing signature')
  assert.equal(d.status, 'returned')
  assert.equal(d.declineReason, 'Missing signature')
  assert.equal(d.route.stops[1].note, 'Missing signature')
  assert.equal(routeProgress(d), 'Returned by B')
  d = resend(d, 'Sam', 't3')
  assert.equal(d.status, 'on_route')
  assert.equal(d.route.round, 2)
  assert.equal(currentStop(d).dept, 'A')
  assert.ok(d.route.stops.every((s, i) => s.state === (i === 0 ? 'current' : 'waiting')))
  assert.equal(d.history.length, 3)
})

test('waitingFor lists only documents at that stop', () => {
  const list = [doc(['A']), { ...doc(['B']), id: 'D2' }, { ...doc(['A']), id: 'D3', status: 'returned' }]
  assert.deepEqual(waitingFor(list, 'A').map((d) => d.id), ['D1'])
})

test('tracker steps: sent, each stop, back to the sender', () => {
  let d = { ...doc(['Admin Dept', 'Office of the Chief']), department: 'PCR Dept' }
  d = approveStop(d, 'Admin Dept', 'Ana', 't')
  assert.deepEqual(routeSteps(d).map((s) => [s.label, s.state]), [
    ['PCR', 'done'], ['Admin', 'done'], ['Chief', 'current'], ['Print', 'todo'],
  ])
  assert.deepEqual(previewSteps('PCR Dept', ['Admin Dept']).map((s) => s.label), ['PCR', 'Admin', 'Print'])
})

test('the Chief signs off: signed PDF replaces the file, the unsigned one is kept', async () => {
  const { recordsReducer } = await import('../src/records/reducer.js')
  const { signedName } = await import('../src/utils/signPdf.js')
  const original = { name: 'plan.pdf', url: 'blob:1' }
  const d = { ...doc(['Office of the Chief']), department: 'PCR Dept', file: original }
  const state = { documents: [d], requests: [] }
  const signed = { name: signedName('plan.pdf'), url: 'blob:2' }
  const next = recordsReducer(state, { type: 'route/approve', id: 'D1', dept: 'Office of the Chief', file: signed, by: 'Chief', at: 't' }).documents[0]
  assert.equal(next.status, 'ready')
  assert.equal(next.file.name, 'plan-signed.pdf')
  assert.equal(next.originalFile, original)
  assert.equal(next.history[0].action, 'Signed off by the Chief of Police')
  assert.equal(routeSteps(next)[1].sub, 'Signed')
  // someone else can't sign it: nothing changes
  const blocked = recordsReducer(state, { type: 'route/approve', id: 'D1', dept: 'Admin Dept', file: signed, by: 'x', at: 't' }).documents[0]
  assert.equal(blocked, d)
})
