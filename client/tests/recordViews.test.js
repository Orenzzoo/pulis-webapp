import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  approvalQueue, documentLists, documentSection, filterDocuments, filterRequests, legacyRequestsQuery, legacyRequestsTarget, MINE, openCount, OTHERS,
  requestBox, requestBoxes, requestsPathFor, selectableDocument, uploadFeedback,
} from '../src/utils/recordViews.js'

const ADMIN = 'Admin Dept'
const INVES = 'Inves Dept'
const CHIEF = 'Office of the Chief'
const at = (d) => `2026-12-${String(d).padStart(2, '0')}T08:00:00.000Z`

const requests = [
  { id: 'REQ-1', title: 'Service record', department: INVES, to: ADMIN, requester: 'PCpl Uno', status: 'pending', due: at(20), createdAt: at(1) },
  { id: 'REQ-2', title: 'Duty roster', department: 'Operations Dept', to: ADMIN, requester: 'PSSg Dos', status: 'in_progress', due: at(18), createdAt: at(2) },
  { id: 'REQ-3', title: 'Blotter extract', department: ADMIN, to: INVES, requester: 'Admin clerk', status: 'released', due: at(10), createdAt: at(3), documentId: 'DOC-4' },
  { id: 'REQ-4', title: 'Clearance list', department: 'WCPD Dept', to: INVES, requester: 'PCpl Tres', status: 'declined', due: at(9), createdAt: at(5) },
]

const documents = [
  { id: 'DOC-1', title: 'Leave form', department: INVES, status: 'in_review', updatedAt: at(4), createdAt: at(4), history: [{ at: at(4) }] },
  { id: 'DOC-2', title: 'Memo on duty', department: CHIEF, status: 'released', updatedAt: at(6), createdAt: at(6), recipients: [{ dept: INVES }], history: [{ at: at(6) }] },
  { id: 'DOC-3', title: 'Travel order', department: 'Operations Dept', status: 'on_route', updatedAt: at(7), createdAt: at(5),
    route: { stops: [{ dept: ADMIN, state: 'current' }, { dept: INVES, state: 'pending' }] }, history: [{ at: at(5) }, { at: at(7) }] },
  { id: 'DOC-4', title: 'Blotter extract', department: INVES, status: 'released', updatedAt: at(8), createdAt: at(8), history: [{ at: at(8) }] },
  { id: 'DOC-5', title: 'Supply list', department: ADMIN, status: 'released', updatedAt: at(3), createdAt: at(3), history: [{ at: at(3) }] },
]

test('Admin and departments get asked/sent boxes; the Chief one list of everything', () => {
  const admin = requestBoxes(requests, ADMIN)
  assert.deepEqual(admin.asked.map((r) => r.id), ['REQ-1', 'REQ-2'])
  assert.deepEqual(admin.sent.map((r) => r.id), ['REQ-3'])
  const inves = requestBoxes(requests, INVES)
  assert.deepEqual(inves.asked.map((r) => r.id), ['REQ-3', 'REQ-4'])
  assert.deepEqual(inves.sent.map((r) => r.id), ['REQ-1'])
  assert.deepEqual(requestBoxes(requests, CHIEF, true).all.map((r) => r.id), ['REQ-1', 'REQ-2', 'REQ-3', 'REQ-4'])
})

test('a link opens the box its request is in, then box=sent, else asked', () => {
  const boxes = requestBoxes(requests, ADMIN)
  assert.equal(requestBox(boxes, 'REQ-3', null), 'sent')
  assert.equal(requestBox(boxes, 'REQ-1', 'sent'), 'asked')
  assert.equal(requestBox(boxes, null, 'sent'), 'sent')
  assert.equal(requestBox(boxes, 'REQ-404', null), 'asked')
  assert.equal(requestBox(requestBoxes(requests, CHIEF, true), 'REQ-3', 'sent'), 'all')
})

test('request filters count what the search matches and sort open by due date first', () => {
  const { counts, shown } = filterRequests(requests)
  assert.deepEqual(counts, { all: 4, pending: 1, in_progress: 1, released: 1, declined: 1 })
  assert.deepEqual(shown.map((r) => r.id), ['REQ-2', 'REQ-1', 'REQ-4', 'REQ-3'])
  assert.deepEqual(filterRequests(requests, { status: 'pending' }).shown.map((r) => r.id), ['REQ-1'])
  const searched = filterRequests(requests, { status: 'released', query: 'inves' })
  assert.equal(searched.counts.all, 3)
  assert.deepEqual(searched.shown.map((r) => r.id), ['REQ-3'])
  assert.equal(openCount(requests), 2)
})

test('each role has its own Documents sections, unknown views fall back to the first', () => {
  assert.equal(documentSection('admin', 'approvals'), 'approvals')
  assert.equal(documentSection('admin', 'requests'), 'documents')
  assert.equal(documentSection('department', 'received'), 'received')
  assert.equal(documentSection('department', 'forms'), 'uploads')
  assert.equal(documentSection('chief', 'issued'), 'issued')
})

test('documents per section: uploads, received, waiting at our stop, memos issued', () => {
  const inves = documentLists('department', { documents, requests, mine: INVES })
  assert.deepEqual(inves.uploads.map((d) => d.id), ['DOC-1', 'DOC-4'])
  assert.deepEqual(inves.received.map((d) => d.id), ['DOC-2', 'DOC-3'])
  assert.deepEqual(inves.approvals.map((d) => d.id), [])
  const admin = documentLists('admin', { documents, requests, mine: ADMIN })
  assert.equal(admin.documents.length, 5)
  assert.deepEqual(admin.approvals.map((d) => d.id), ['DOC-3'])
  const chief = documentLists('chief', { documents, requests, mine: CHIEF })
  assert.deepEqual(chief.issued.map((d) => d.id), ['DOC-2'])
})

test('document filters: scope, status and search, newest change first', () => {
  const all = filterDocuments(documents, { mine: ADMIN })
  assert.deepEqual(all.shown.map((d) => d.id), ['DOC-4', 'DOC-3', 'DOC-2', 'DOC-1', 'DOC-5'])
  assert.equal(all.counts.released, 3)
  assert.deepEqual(filterDocuments(documents, { scope: MINE, mine: ADMIN }).shown.map((d) => d.id), ['DOC-5'])
  assert.equal(filterDocuments(documents, { scope: OTHERS, mine: ADMIN }).counts.all, 4)
  assert.deepEqual(filterDocuments(documents, { scope: INVES, status: 'released', mine: ADMIN }).shown.map((d) => d.id), ['DOC-4'])
  assert.deepEqual(filterDocuments(documents, { query: 'memo' }).shown.map((d) => d.id), ['DOC-2'])
})

test('"On a path" gathers every routed status, and its count matches what it shows', () => {
  const routed = [
    ...documents,
    { ...documents[2], id: 'DOC-6', status: 'returned', updatedAt: at(9) },
    { ...documents[2], id: 'DOC-7', status: 'ready', updatedAt: at(10) },
    { ...documents[2], id: 'DOC-8', status: 'printed', updatedAt: at(11) },
  ]
  const onPath = filterDocuments(routed, { status: 'on_path', mine: ADMIN })
  assert.deepEqual(onPath.shown.map((d) => d.id), ['DOC-8', 'DOC-7', 'DOC-6', 'DOC-3'])
  assert.equal(onPath.counts.on_path, 4)
  assert.equal(onPath.counts.all, routed.length)
})

test('approvals queue oldest wait first; an approved document stays open in approvals', () => {
  const later = { ...documents[2], id: 'DOC-9', history: [{ at: at(9) }] }
  assert.deepEqual(approvalQueue([later, documents[2]]).map((d) => d.id), ['DOC-3', 'DOC-9'])
  const lists = documentLists('department', { documents, requests, mine: INVES })
  assert.equal(selectableDocument('approvals', lists, documents, 'DOC-3', INVES)?.id, 'DOC-3')
  assert.equal(selectableDocument('approvals', lists, documents, 'DOC-1', INVES), null)
  assert.equal(selectableDocument('uploads', lists, documents, 'DOC-2', INVES), null)
  assert.equal(selectableDocument('received', lists, documents, 'DOC-2', INVES)?.id, 'DOC-2')
})

test('a document without history waits from its last update, else from when it was made', () => {
  const noHistory = { id: 'DOC-A', updatedAt: at(5) }
  const emptyHistory = { id: 'DOC-B', history: [], updatedAt: at(2) }
  const createdOnly = { id: 'DOC-C', createdAt: at(1) }
  const withHistory = { id: 'DOC-D', history: [{ at: at(3) }], updatedAt: at(0) }
  assert.deepEqual(approvalQueue([noHistory, emptyHistory, createdOnly, withHistory]).map((d) => d.id), ['DOC-C', 'DOC-B', 'DOC-D', 'DOC-A'])
})

test('upload confirmation says a routed upload went along its path, whoever uploaded it', () => {
  assert.equal(uploadFeedback('department', true), 'Document sent along its path.')
  assert.equal(uploadFeedback('admin', true), 'Document sent along its path.')
  assert.equal(uploadFeedback('admin', false), 'Document filed.')
  assert.equal(uploadFeedback('department', false), 'Document uploaded for review.')
})

test('the Requests page sits next to each role\'s Documents page', () => {
  assert.equal(requestsPathFor('/admin/documents'), '/admin/requests')
  assert.equal(requestsPathFor('/operations/documents/'), '/operations/requests')
  assert.equal(requestsPathFor('/hrau'), '/hrau/requests')
  assert.equal(requestsPathFor('/chief/documents'), '/chief/requests')
})

test('legacy Documents request links map to the Requests page with the same record', () => {
  const q = (kind, search) => legacyRequestsQuery(kind, new URLSearchParams(search))
  assert.equal(q('admin', 'view=requests&box=sent&id=REQ-3'), 'box=sent&id=REQ-3')
  assert.equal(q('admin', 'view=requests&new=ask&box=sent'), 'new=ask&box=sent')
  assert.equal(q('admin', 'view=requests&new=1'), 'new=1')
  assert.equal(q('admin', 'view=approvals&id=DOC-3'), null)
  assert.equal(q('admin', 'view=asked'), null)
  assert.equal(q('department', 'view=requests&id=REQ-1'), 'id=REQ-1&box=sent')
  assert.equal(q('department', 'view=asked&id=REQ-3'), 'id=REQ-3')
  assert.equal(q('department', 'new=request'), 'new=ask&box=sent')
  assert.equal(q('department', 'new=upload'), null)
  assert.equal(q('chief', 'view=requests&id=REQ-2'), 'id=REQ-2')
  assert.equal(q('department', 'id=DOC-1'), null)
})

test('legacy redirects keep every other parameter, repeated ones in order, and the #fragment', () => {
  const target = (kind, pathname, search, hash) => legacyRequestsTarget(kind, { pathname, search, hash })
  assert.deepEqual(target('admin', '/admin/documents', '?view=requests&tag=a&id=REQ-3&tag=b', '#history'),
    { pathname: '/admin/requests', search: '?tag=a&id=REQ-3&tag=b', hash: '#history' })
  assert.deepEqual(target('department', '/inves', '?view=asked&id=REQ-1&f=1&f=2', '#top'),
    { pathname: '/inves/requests', search: '?id=REQ-1&f=1&f=2', hash: '#top' })
  assert.deepEqual(target('department', '/hrau/', '?new=request&x=1&x=2', ''),
    { pathname: '/hrau/requests', search: '?new=ask&x=1&x=2&box=sent', hash: '' })
  // Nothing left but the redirect: no stray "?".
  assert.deepEqual(target('chief', '/chief/documents', '?view=requests', '#a'), { pathname: '/chief/requests', search: '', hash: '#a' })
  // An encoded value survives as it was.
  assert.equal(target('admin', '/admin/documents', '?view=requests&q=a%26b%20c', '').search, '?q=a%26b+c')
  assert.equal(target('admin', '/admin/documents', '?view=approvals&a=1&a=2', '#x'), null)
})
