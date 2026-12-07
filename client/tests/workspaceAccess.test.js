import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  onPath, selectableApproval, selectableRequest, selectableUpload, releasedDocument, uploadMessage, waitingQueue,
} from '../src/pages/department/utils/records.js'
import { showsWorkspace, cameFromWorkspace, classicDestination } from '../src/utils/workspaceNavigation.js'
import { makeRoute } from '../src/utils/routes.js'

const OPS = 'Operations Dept'
const HRAU = 'HRAU Dept'
const doc = (id, department, extra = {}) => ({
  id, department, status: 'in_review', route: null, history: [{ at: '2026-01-02T00:00:00Z', action: 'x' }], ...extra,
})
const documents = [
  doc('DOC-1', OPS),
  doc('DOC-2', HRAU),
  doc('DOC-3', HRAU, { status: 'on_route', route: makeRoute([OPS, 'Office of the Chief']) }),
  doc('DOC-4', HRAU, { status: 'on_route', route: makeRoute(['PCR Dept']) }),
  doc('DOC-5', HRAU, { status: 'ready', route: { round: 1, stops: [{ dept: OPS, state: 'approved' }] } }),
]
const requests = [
  { id: 'REQ-1', department: OPS, status: 'released', documentId: 'DOC-2' },
  { id: 'REQ-2', department: HRAU, status: 'released', documentId: 'DOC-2' },
  { id: 'REQ-3', department: OPS, status: 'pending', documentId: '' },
]

test('a department can select its own upload and request', () => {
  assert.equal(selectableUpload(documents, OPS, 'DOC-1').id, 'DOC-1')
  assert.equal(selectableRequest(requests, OPS, 'REQ-1').id, 'REQ-1')
})

test("another department's upload or request is not selectable", () => {
  assert.equal(selectableUpload(documents, OPS, 'DOC-2'), undefined)
  assert.equal(selectableRequest(requests, OPS, 'REQ-2'), undefined)
})

test('a document on our path is selectable in approvals, even after we approved', () => {
  assert.equal(selectableApproval(documents, OPS, 'DOC-3').id, 'DOC-3')
  assert.equal(selectableApproval(documents, OPS, 'DOC-5').id, 'DOC-5')
})

test('a document not on our path is not selectable in approvals', () => {
  assert.equal(selectableApproval(documents, OPS, 'DOC-4'), undefined)
  assert.equal(selectableApproval(documents, OPS, 'DOC-1'), undefined)
  assert.equal(onPath(doc('X', HRAU), OPS), false)
})

test('the waiting queue holds only documents currently at our stop', () => {
  assert.deepEqual(waitingQueue(documents, OPS).map((d) => d.id), ['DOC-3'])
  assert.deepEqual(waitingQueue(documents, 'Office of the Chief'), [])
})

test('a released request resolves its document only through our own request', () => {
  assert.equal(releasedDocument(requests, documents, OPS, 'REQ-1').id, 'DOC-2')
  assert.equal(releasedDocument(requests, documents, OPS, 'REQ-2'), undefined)
  assert.equal(releasedDocument(requests, documents, OPS, 'REQ-3'), undefined)
})

test('upload feedback says when a document was sent along its path', () => {
  assert.equal(uploadMessage({ status: 'on_route' }), 'Document sent along its path.')
  assert.equal(uploadMessage({ status: 'in_review' }), 'Document uploaded.')
})

test('the workspace view needs a shell, a non-station-wide page and the layout parameter', () => {
  const on = new URLSearchParams('layout=workspace')
  assert.equal(showsWorkspace({ shell: {}, params: on }), true)
  assert.equal(showsWorkspace({ shell: null, params: on }), false)
  assert.equal(showsWorkspace({ shell: {}, params: on, stationWide: true }), false)
  assert.equal(showsWorkspace({ shell: {}, params: new URLSearchParams('') }), false)
})

test('classic links from the workspace carry from=workspace and no layout', () => {
  const to = classicDestination('/admin/messages')
  assert.equal(to.search, 'from=workspace')
  assert.equal(cameFromWorkspace(new URLSearchParams(to.search)), true)
  assert.equal(cameFromWorkspace(new URLSearchParams('')), false)
})
