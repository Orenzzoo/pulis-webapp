import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  dateFromDue, docCode, dueFromDate, friendlyError, groupHistory, mapDocument, mapRequest, reqCode, safeFileName,
} from '../src/records/mapRows.js'

const history = groupHistory([
  { entity_type: 'document', entity_id: 'd1', action: 'Approved for Admin Dept', actor_name: 'PSSg Admin Staff', created_at: '2026-12-09T03:00:00Z' },
  { entity_type: 'document', entity_id: 'd1', action: 'Sent along a path: Admin Dept → Chief of Police', actor_name: 'PMSg Ops Staff', created_at: '2026-12-09T02:00:00Z' },
  { entity_type: 'document_request', entity_id: 'r1', action: 'Sent request', actor_name: 'PMSg Ops Staff', created_at: '2026-12-09T01:00:00Z' },
])

const docRow = {
  id: 'd1', doc_no: 7, type: 'report', title: 'Spot report', ref_no: 'SR-1', notes: '', status: 'on_route',
  decline_reason: '', created_at: '2026-12-09T02:00:00Z', updated_at: '2026-12-09T03:00:00Z',
  file_path: 'dept/x/a.pdf', original_file_path: null, file_name: 'a.pdf', mime: 'application/pdf', size_bytes: 1200,
  department: { name: 'Operations Dept' },
  uploader: { rank: 'PMSg', first_name: 'Ops', last_name: 'Staff' },
  // older PostgREST returns the one-to-one route as a list
  route: [{
    round: 1,
    stops: [
      { position: 2, state: 'current', acted_at: null, note: '', department: { name: 'Office of the Chief' }, actor: null },
      { position: 1, state: 'approved', acted_at: '2026-12-09T03:00:00Z', note: '', department: { name: 'Admin Dept' }, actor: { rank: 'PSSg', first_name: 'Admin', last_name: 'Staff' } },
    ],
  }],
}

test('codes people read out', () => {
  assert.equal(docCode(7), 'DOC-0007')
  assert.equal(reqCode(123), 'REQ-0123')
})

test('a document row becomes the shape pages read', () => {
  const doc = mapDocument(docRow, history, new Map([['dept/x/a.pdf', 'https://signed/a']]))
  assert.equal(doc.id, 'DOC-0007')
  assert.equal(doc.dbId, 'd1')
  assert.equal(doc.department, 'Operations Dept')
  assert.equal(doc.uploadedBy, 'PMSg Ops Staff')
  assert.deepEqual(doc.route.stops.map((s) => [s.dept, s.state, s.by]), [
    ['Admin Dept', 'approved', 'PSSg Admin Staff'],
    ['Office of the Chief', 'current', ''],
  ])
  assert.deepEqual(doc.file, { name: 'a.pdf', size: 1200, type: 'application/pdf', url: 'https://signed/a', path: 'dept/x/a.pdf' })
  assert.equal(doc.originalFile, null)
  assert.deepEqual(doc.history.map((h) => h.by), ['PMSg Ops Staff', 'PSSg Admin Staff']) // oldest first
})

test('a document without a path or file', () => {
  const doc = mapDocument({ ...docRow, route: null, file_path: '' }, new Map(), new Map())
  assert.equal(doc.route, null)
  assert.equal(doc.file, null)
  assert.deepEqual(doc.history, [])
})

test('a request row, released with a document', () => {
  const req = mapRequest({
    id: 'r1', req_no: 3, requester_name: 'PMSg Ops Staff', item_requested: 'Duty roster', purpose: '',
    due_date: '2026-12-11', is_urgent: true, status: 'released', decline_reason: '',
    released_document_id: 'd1', released_physically: false, created_at: '2026-12-09T01:00:00Z',
    department: { name: 'Operations Dept' },
  }, history, new Map([['d1', 'DOC-0007']]))
  assert.equal(req.id, 'REQ-0003')
  assert.equal(req.title, 'Duty roster')
  assert.equal(req.documentId, 'DOC-0007')
  assert.equal(new Date(req.due).getHours(), 17)
  assert.equal(req.history[0].action, 'Sent request')
})

test('due dates survive the round trip', () => {
  assert.equal(dateFromDue(dueFromDate('2026-12-31')), '2026-12-31')
  assert.equal(dueFromDate(null), null)
})

test('errors and file names', () => {
  assert.match(friendlyError('TypeError: Failed to fetch'), /reach the server/)
  assert.match(friendlyError('mime type image/gif is not supported'), /PDF, JPG, PNG or DOCX/)
  assert.equal(friendlyError('Only the Admin Dept reviews documents.'), 'Only the Admin Dept reviews documents.')
  assert.equal(safeFileName('Spot report (final) #2.pdf'), 'Spot_report_final_2.pdf')
})

test('a request says which department was asked', () => {
  const row = {
    id: 'u1', req_no: 7, requester_name: 'PSSg A', item_requested: 'Service record', purpose: '',
    due_date: null, is_urgent: false, status: 'pending', decline_reason: '', released_document_id: null,
    released_physically: false, created_at: '2026-12-09T00:00:00Z',
    department: { name: 'Admin Dept' }, to_department: [{ name: 'HRAU Dept' }],
  }
  const req = mapRequest(row, new Map(), new Map())
  assert.equal(req.department, 'Admin Dept')
  assert.equal(req.to, 'HRAU Dept')
})
