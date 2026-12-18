import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildSearchItems, groupResults, pcrReportItems, resultsSummary, searchItems } from '../src/utils/search.js'
import { searchNav } from '../src/search/useWorkspaceSearch.js'
import * as admin from '../src/pages/admin/utils/navigation.js'
import * as ops from '../src/pages/operations/utils/navigation.js'
import * as pcr from '../src/pages/pcr/utils/navigation.js'
import { makeRoute } from '../src/utils/routes.js'

const ADMIN = 'Admin Dept'
const OPS = 'Operations Dept'
const HRAU = 'HRAU Dept'
const LOG = 'Logistics Dept'

const documents = [
  { id: 'DOC-1', title: 'Holiday Deployment Plan', department: OPS, uploadedBy: 'PLt Navarro', type: 'directive' },
  { id: 'DOC-2', title: 'Confidential Audit Memo', department: HRAU, uploadedBy: 'PSSg Reyes', type: 'report' },
  { id: 'DOC-3', title: 'Detail Order Alpha', department: LOG, uploadedBy: 'PSMS Lim', type: 'report', route: makeRoute([OPS, ADMIN]) },
]
const requests = [
  // Requests go from one department to another (`to`); these are both asked of Admin.
  { id: 'REQ-1', title: 'Duty Roster Copy', department: OPS, to: ADMIN, requester: 'PLt Navarro' },
  { id: 'REQ-2', title: 'Secret Clearance Request', department: HRAU, to: ADMIN, requester: 'PSSg Reyes' },
]
const docTypes = [{ id: 'report', label: 'Report' }, { id: 'directive', label: 'Directive' }]
const chatParties = [ADMIN, OPS, HRAU, LOG]
const threads = {
  'Admin Dept|Operations Dept': { messages: [{ id: 'm1', body: 'Roster approved', sender: 'Admin' }] },
  'Admin Dept|HRAU Dept': { messages: [{ id: 'm2', body: 'Private HRAU talk', sender: 'Admin' }] },
}
const announcements = [
  { id: 'A-1', title: 'All hands', body: 'Meet', postedBy: 'Chief', audience: [OPS], postedAt: '2026-01-01T00:00:00Z', readBy: {} },
  { id: 'A-2', title: 'HRAU only notice', body: 'Secret', postedBy: 'Chief', audience: [HRAU], postedAt: '2026-01-02T00:00:00Z', readBy: {} },
]

function itemsFor(account, nav, mine) {
  return buildSearchItems({ nav, account, documents, requests, docTypes, chatParties, threads, mine, announcements })
}
const keys = (items, group) => items.filter((i) => i.group === group).map((i) => i.key)

test('Admin searches every document and the requests asked of it', () => {
  const items = itemsFor({ role: 'Admin', department: ADMIN }, admin.NAV, ADMIN)
  assert.deepEqual(keys(items, 'documents'), ['doc:DOC-1', 'doc:DOC-2', 'doc:DOC-3'])
  assert.deepEqual(keys(items, 'requests'), ['req:REQ-1', 'req:REQ-2'])
})

test('Operations finds its own documents and the ones on its path, never another department\'s', () => {
  const items = itemsFor({ role: 'Operations', department: OPS }, ops.NAV, OPS)
  assert.deepEqual(keys(items, 'documents'), ['doc:DOC-1', 'doc:DOC-3'])
  assert.deepEqual(keys(items, 'requests'), ['req:REQ-1'])
  const everything = JSON.stringify(items)
  for (const hidden of ['Confidential Audit Memo', 'Secret Clearance', 'Private HRAU talk', 'HRAU only notice']) {
    assert.equal(everything.includes(hidden), false, hidden)
  }
  // a typed query cannot surface it either
  assert.deepEqual(searchItems(items, 'confidential'), [])
  assert.deepEqual(searchItems(items, 'secret'), [])
})

test('a path document opens For our approval, an own upload opens Our uploads', () => {
  const items = itemsFor({ role: 'Operations', department: OPS }, ops.NAV, OPS)
  const own = items.find((i) => i.key === 'doc:DOC-1')
  const routed = items.find((i) => i.key === 'doc:DOC-3')
  assert.equal(own.where[1], 'Our uploads')
  assert.equal(routed.where[1], 'For our approval')
})

test('PCR sees only what its own pages list', () => {
  const items = itemsFor({ role: 'PCR', department: 'PCR Dept' }, pcr.SHELL_NAV, 'PCR Dept')
  assert.deepEqual(keys(items, 'documents'), [])
  assert.deepEqual(keys(items, 'requests'), [])
  assert.deepEqual(keys(items, 'announcements'), [])
})

test('messages and announcements are limited to the role\'s own conversations and audience', () => {
  const items = itemsFor({ role: 'Operations', department: OPS }, ops.NAV, OPS)
  assert.deepEqual(keys(items, 'announcements'), ['ann:A-1'])
  const messages = items.filter((i) => i.group === 'messages')
  assert.equal(messages.some((m) => m.title.includes('Private')), false)
})

test('the Chief searches station-wide, like the Chief pages', () => {
  const nav = [{ label: 'Documents', to: '/chief/documents' }]
  const items = itemsFor({ role: 'Chief', department: 'Office of the Chief' }, nav, 'Office of the Chief')
  assert.equal(keys(items, 'documents').length, 3)
})

test('PCR search opens reports, pages and records on their Concept B pages, with no layout', () => {
  const reports = [{ id: 'PCR-0007', date: '2026-12-17', preparedBy: 'PCpl Sample', notedBy: 'PCpt Sample',
    activities: [{ type: 'Barangay visitation', topic: 'Crime prevention tips', venue: 'Brgy. Sample hall', details: '', personnel: [] }] }]
  const found = searchItems(pcrReportItems(reports, '/pcr/reports', 'Submitted reports'), 'crime prevention')
  assert.deepEqual(found.map((i) => [i.to, i.where.join(' / ')]), [['/pcr/reports?id=PCR-0007', 'Submitted reports / Daily activity reports']])
  const items = itemsFor({ role: 'PCR', department: 'PCR Dept' }, pcr.SHELL_NAV, 'PCR Dept')
  const pages = items.filter((i) => i.group === 'pages').map((i) => i.to)
  assert.deepEqual(pages, pcr.SHELL_NAV.map((n) => n.to))
  for (const item of items) assert.doesNotMatch(item.to, /layout=|from=workspace/, item.key)
})

test('the workspace nav feeds the shared search as labels', () => {
  assert.deepEqual(searchNav([{ title: 'Overview', to: '/admin' }, { title: 'Requests', to: '/admin/requests' }]),
    [{ label: 'Overview', to: '/admin' }, { label: 'Requests', to: '/admin/requests' }])
  const pages = itemsFor({ role: 'PCR', department: 'PCR Dept' }, pcr.SHELL_NAV, 'PCR Dept').filter((i) => i.group === 'pages')
  assert.ok(pages.some((p) => p.title === 'Submitted reports'))
  assert.equal(groupResults(searchItems(pages, 'submit'))[0].id, 'pages')
})

test('the result count is announced', () => {
  assert.equal(resultsSummary({ showing: false, results: [], query: 'x' }), '')
  assert.match(resultsSummary({ showing: true, results: [], query: ' zz ' }), /No results for zz\./)
  assert.match(resultsSummary({ showing: true, results: [{}], query: 'a' }), /^1 result\./)
  assert.match(resultsSummary({ showing: true, results: [{}, {}], query: 'a' }), /^2 results\./)
})

test('PCR\'s sidebar lists Requests with its badge, and search opens requests there', () => {
  const entry = pcr.SHELL_NAV.find((n) => n.label === 'Requests')
  assert.deepEqual([entry.to, entry.badge], ['/pcr/requests', 'requests'])
  const PCR = 'PCR Dept'
  const asked = [
    { id: 'REQ-7', title: 'Patrol log copy', department: OPS, to: PCR, requester: 'PLt Sample' },
    { id: 'REQ-8', title: 'Outreach photos', department: PCR, to: ADMIN, requester: 'PCpl Sample' },
  ]
  const items = buildSearchItems({ nav: pcr.SHELL_NAV, account: { role: 'PCR', department: PCR }, documents: [], requests: asked,
    docTypes, chatParties, threads: {}, mine: PCR, announcements: [] })
  assert.deepEqual(items.filter((i) => i.group === 'requests').map((i) => [i.to, i.where.join(' / ')]), [
    ['/pcr/requests?id=REQ-7', 'Requests / Asked of us'],
    ['/pcr/requests?id=REQ-8', 'Requests / Sent by us'],
  ])
})
