import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  onPath, selectableApproval, selectableRequest, selectableUpload, uploadMessage, waitingQueue,
} from '../src/pages/department/utils/records.js'
import {
  cameFromWorkspace, classicDestination, pageWorkspaceDestination, showsWorkspace, workspaceEligible,
} from '../src/utils/workspaceNavigation.js'
import { opsWorkspaceDestination } from '../src/pages/operations/utils/reports.js'
import { CLASSIC_PAGES, NAV, WORKSPACE_NAV } from '../src/pages/pcr/utils/navigation.js'
import { withId } from '../src/pages/pcr/utils/workspaceFocus.js'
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

test('the waiting queue tolerates a document without history', () => {
  const bare = { ...documents.find((d) => d.id === 'DOC-3'), history: undefined }
  assert.deepEqual(waitingQueue([bare], OPS).map((d) => d.id), ['DOC-3'])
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

test('only Admin, Operations and PCR are eligible for the workspace', () => {
  for (const role of ['Admin', 'Operations', 'PCR']) assert.equal(workspaceEligible(role), true, role)
  for (const role of ['Chief', 'Logistics', 'Police Clearance', 'TOC', 'Inves', 'HRAU', 'WCPD', undefined]) {
    assert.equal(workspaceEligible(role), false, String(role))
  }
})

test('a role layout without a shell never shows the workspace, whatever the URL says', () => {
  const params = new URLSearchParams('layout=workspace&layout=workspace&id=PCR-0001')
  assert.equal(showsWorkspace({ shell: null, params }), false)
  assert.equal(showsWorkspace({ shell: { title: 'PCR' }, params }), true)
})

test('links between pages of one role keep layout and unrelated params, drop page-only ones', () => {
  const to = pageWorkspaceDestination('/pcr/reports', new URLSearchParams('foo=1&foo=2&id=PCR-1&view=requests&new=upload'))
  assert.equal(to.pathname, '/pcr/reports')
  assert.equal(to.search, 'foo=1&foo=2&layout=workspace')
  assert.equal(opsWorkspaceDestination, pageWorkspaceDestination)
})

test('classic links from the PCR workspace keep the way back', () => {
  assert.deepEqual(classicDestination('/pcr/messages'), { pathname: '/pcr/messages', search: 'from=workspace' })
})

test('PCR destinations stay under /pcr; only Messages and Announcements open the Classic page', () => {
  assert.ok(WORKSPACE_NAV.every((d) => d.to === '/pcr' || d.to.startsWith('/pcr/')))
  assert.deepEqual(WORKSPACE_NAV.filter((d) => d.classic).map((d) => d.to), Object.keys(CLASSIC_PAGES))
  assert.deepEqual(WORKSPACE_NAV.map((d) => d.to), NAV.map((d) => d.to))
  assert.deepEqual(WORKSPACE_NAV.map((d) => d.badge), NAV.map((d) => d.badge))
})

test('PCR Dept documents follow the same department selectors', () => {
  const PCR = 'PCR Dept'
  assert.equal(selectableUpload([doc('DOC-9', PCR)], PCR, 'DOC-9').id, 'DOC-9')
  assert.equal(selectableUpload(documents, PCR, 'DOC-1'), undefined)
  assert.equal(selectableApproval(documents, PCR, 'DOC-4').id, 'DOC-4')
  assert.deepEqual(waitingQueue(documents, PCR).map((d) => d.id), ['DOC-4'])
})

test('selecting and closing a PCR report changes only id', () => {
  const params = new URLSearchParams('layout=workspace&foo=1&foo=2')
  const open = withId(params, 'PCR-0001')
  assert.equal(open.toString(), 'layout=workspace&foo=1&foo=2&id=PCR-0001')
  assert.equal(withId(open, null).toString(), 'layout=workspace&foo=1&foo=2')
})
