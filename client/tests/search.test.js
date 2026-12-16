import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  documentItems,
  groupResults,
  pageItems,
  personnelItems,
  requestItems,
  searchItems,
} from '../src/utils/search.js'

const typeLabel = (id) => id
const DOCS = [
  { id: 'DOC-1', title: 'Holiday Deployment Plan', refNo: 'OPS-P 7', department: 'Operations Dept', uploadedBy: 'PLt Navarro', type: 'directive' },
  { id: 'DOC-2', title: 'Detail Order', department: 'Inves Dept', uploadedBy: 'PSSg Reyes', type: 'special_order',
    route: { stops: [{ dept: 'HRAU Dept' }, { dept: 'Admin Dept' }] } },
  { id: 'DOC-3', title: 'Repair Request', department: 'Logistics Dept', uploadedBy: 'PSMS Lim', type: 'report' },
]

test('admin finds every document, opened on the documents page', () => {
  const items = documentItems(DOCS, { mine: 'Admin Dept', seesAll: true, docsPath: '/admin/documents', typeLabel })
  assert.equal(items.length, 3)
  assert.deepEqual(items[0].where, ['Documents', 'All documents'])
  assert.equal(items[0].to, '/admin/documents?id=DOC-1')
})

test('a department finds only its own uploads and documents on its path', () => {
  const items = documentItems(DOCS, { mine: 'HRAU Dept', seesAll: false, docsPath: '/hrau', typeLabel })
  assert.deepEqual(items.map((i) => i.key), ['doc:DOC-2'])
  assert.deepEqual(items[0].where, ['Documents', 'For our approval'])
  assert.equal(items[0].to, '/hrau?view=approvals&id=DOC-2')

  const own = documentItems(DOCS, { mine: 'Logistics Dept', seesAll: false, docsPath: '/logistics', typeLabel })
  assert.deepEqual(own.map((i) => [i.key, i.where[1], i.to]), [['doc:DOC-3', 'Our uploads', '/logistics?id=DOC-3']])
})

test('requests link to the tab they are in, and departments only see their own', () => {
  const reqs = [
    { id: 'REQ-1', title: 'Certificate of Employment', department: 'Inves Dept', to: 'Admin Dept', requester: 'PSSg Reyes' },
    { id: 'REQ-2', title: 'Duty Roster', department: 'Operations Dept', to: 'Admin Dept', requester: 'PLt Navarro' },
    { id: 'REQ-3', title: 'Blotter extract', department: 'WCPD Dept', to: 'Inves Dept', requester: 'PCpl Santos' },
  ]
  const inves = requestItems(reqs, { mine: 'Inves Dept', seesAll: false, docsPath: '/inves' })
  assert.deepEqual(inves.map((i) => [i.key, i.where[1], i.to]), [
    ['req:REQ-1', 'Our requests', '/inves?view=requests&id=REQ-1'],
    ['req:REQ-3', 'Asked of us', '/inves?view=asked&id=REQ-3'],
  ])
  // Admin finds what it was asked for or sent; the Chief finds everything.
  assert.equal(requestItems(reqs, { mine: 'Admin Dept', seesAll: true, docsPath: '/admin/documents' }).length, 2)
  assert.equal(requestItems(reqs, { mine: 'Office of the Chief', seesAll: true, docsPath: '/chief/documents' }).length, 3)

  // With a Requests page, results open there; the page picks the box the request is in.
  const paged = requestItems(reqs, { mine: 'Inves Dept', seesAll: false, docsPath: '/inves', requestsPath: '/inves/requests' })
  assert.deepEqual(paged.map((i) => [i.where.join(' / '), i.to]), [
    ['Requests / Sent by us', '/inves/requests?id=REQ-1'],
    ['Requests / Asked of us', '/inves/requests?id=REQ-3'],
  ])
  const admin = requestItems(reqs, { mine: 'Admin Dept', seesAll: true, docsPath: '/admin/documents', requestsPath: '/admin/requests' })
  assert.deepEqual(admin.map((i) => i.where[1]), ['Asked of Admin', 'Asked of Admin'])
})

test('a person opens on their batch in Attendance', () => {
  const [item, offDuty] = personnelItems(
    [
      { id: 'P-1001', rank: 'PCpl', name: 'Juan Dela Cruz', unit: 'Operations Dept', shiftId: 'alpha' },
      { id: 'P-1002', rank: 'Pat', name: 'Ana Santos', unit: 'PCR Dept', shiftId: null },
    ],
    [{ id: 'alpha', name: 'Batch Alpha' }],
    '/admin/attendance',
  )
  assert.deepEqual(item.where, ['Attendance', 'Batch Alpha'])
  assert.equal(item.to, '/admin/attendance?batch=alpha&person=P-1001')
  assert.deepEqual(offDuty.where, ['Attendance', 'No batch'])
  assert.equal(offDuty.to, '/admin/attendance?person=P-1002')
})

test('every word must match, title matches come first, grouped in a fixed order', () => {
  const items = [
    ...documentItems(DOCS, { mine: 'Admin Dept', seesAll: true, docsPath: '/d', typeLabel }),
    ...pageItems([{ label: 'Documents', to: '/d' }, { label: 'Soon' }]),
  ]
  assert.deepEqual(searchItems(items, 'reyes order').map((i) => i.key), ['doc:DOC-2'])
  assert.deepEqual(searchItems(items, '   '), [])
  assert.deepEqual(searchItems(items, 'nothing like this'), [])

  // "plan" is in DOC-1's title; "PLt" (uploadedBy) also contains "pl" but not in a title
  const pl = searchItems(items, 'pl')
  assert.equal(pl[0].key, 'doc:DOC-1')

  // equally good matches: pages are listed before documents
  const mixed = searchItems(items, 'd')
  assert.equal(groupResults(mixed)[0].id, 'pages')
})

test('the group with the best match comes first', () => {
  const items = [
    { key: 'p', group: 'personnel', title: 'Pat Ramos', text: 'pat ramos inves dept' },
    { key: 'c', group: 'messages', title: 'Inves Dept', text: 'inves dept' },
  ]
  assert.deepEqual(searchItems(items, 'inves dept').map((i) => i.key), ['c', 'p'])
  assert.deepEqual(groupResults(searchItems(items, 'inves')).map((g) => g.id), ['messages', 'personnel'])
})

test('at most five results per group', () => {
  const many = Array.from({ length: 9 }, (_, i) => ({ id: `DOC-${i}`, title: `Memo ${i}`, department: 'Admin Dept', type: 'memorandum' }))
  const items = documentItems(many, { mine: 'Admin Dept', seesAll: true, docsPath: '/d', typeLabel })
  assert.equal(searchItems(items, 'memo').length, 5)
})
