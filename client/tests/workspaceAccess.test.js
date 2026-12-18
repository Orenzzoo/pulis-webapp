import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cameFromWorkspace, classicDestination, pageWorkspaceDestination, showsWorkspace, withoutWorkspace,
} from '../src/utils/workspaceNavigation.js'
import { SHELL_NAV } from '../src/pages/pcr/utils/navigation.js'
import { pcrLegacyRedirect, reportsSearch } from '../src/pages/pcr/utils/pcrView.js'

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

test('a role layout without a shell never shows the workspace, whatever the URL says', () => {
  const params = new URLSearchParams('layout=workspace&layout=workspace&id=PCR-0001')
  assert.equal(showsWorkspace({ shell: null, params }), false)
  assert.equal(showsWorkspace({ shell: { title: 'PCR' }, params }), true)
})

test('links between pages of one role keep layout and unrelated params, drop page-only ones', () => {
  const to = pageWorkspaceDestination('/pcr/reports', new URLSearchParams('foo=1&foo=2&id=PCR-1&view=requests&new=upload'))
  assert.equal(to.pathname, '/pcr/reports')
  assert.equal(to.search, 'foo=1&foo=2&layout=workspace')
})

test('the PCR sidebar is the Concept B one: two report pages, then the shared record pages, all under /pcr', () => {
  assert.deepEqual(SHELL_NAV.map((d) => [d.group, d.label, d.to]), [
    ['Reports', 'Daily report', '/pcr'],
    ['Reports', 'Submitted reports', '/pcr/reports'],
    ['Records & communication', 'Documents', '/pcr/documents'],
    ['Records & communication', 'Requests', '/pcr/requests'],
    ['Records & communication', 'Messages', '/pcr/messages'],
    ['Records & communication', 'Announcements', '/pcr/announcements'],
  ])
  assert.equal(SHELL_NAV[0].end, true, 'Daily report is not highlighted on Submitted reports')
  assert.deepEqual(SHELL_NAV.map((d) => d.badge ?? null), [null, null, 'documents', 'requests', 'messages', 'announcements'])
  assert.ok(SHELL_NAV.every((d) => typeof d.Icon === 'function' || typeof d.Icon === 'object'))
})

test('selecting and closing a PCR report changes only id', () => {
  const params = new URLSearchParams('foo=1&foo=2&range=week')
  const open = reportsSearch(params, { range: 'week', id: 'PCR-0001' })
  assert.equal(open, '?foo=1&foo=2&range=week&id=PCR-0001')
  assert.equal(reportsSearch(new URLSearchParams(open), { range: 'week', id: null }), '?foo=1&foo=2&range=week')
})

test('every legacy Admin workspace link opens the same Concept B page, parameters and hash kept', () => {
  const go = (url) => { const u = new URL(url, 'http://x'); return withoutWorkspace({ pathname: u.pathname, search: u.search, hash: u.hash }) }
  assert.deepEqual(go('/admin?layout=workspace'), { pathname: '/admin', search: '', hash: '' })
  assert.deepEqual(go('/admin/requests?layout=workspace&id=REQ-1#hist'), { pathname: '/admin/requests', search: 'id=REQ-1', hash: '#hist' })
  assert.deepEqual(go('/admin/documents?view=approvals&layout=workspace&id=DOC-1'), { pathname: '/admin/documents', search: 'view=approvals&id=DOC-1', hash: '' })
  // Repeated parameters stay, in order; every `layout` goes.
  assert.deepEqual(go('/admin/attendance?tag=a&layout=workspace&tag=b&layout=workspace'), { pathname: '/admin/attendance', search: 'tag=a&tag=b', hash: '' })
  assert.equal(go('/admin/requests?id=REQ-1'), null)
  assert.equal(go('/admin?layout=classic'), null)
})

test('every legacy PCR Workspace link opens the same Concept B page, parameters and hash kept', () => {
  const go = (url) => { const u = new URL(url, 'http://x'); return pcrLegacyRedirect({ pathname: u.pathname, search: u.search, hash: u.hash }) }
  assert.deepEqual(go('/pcr/requests?a=1&layout=workspace&a=2'), { pathname: '/pcr/requests', search: 'a=1&a=2', hash: '' })
  assert.deepEqual(go('/pcr/documents?layout=workspace'), { pathname: '/pcr/documents', search: '', hash: '' })
  assert.deepEqual(go('/pcr/requests?id=REQ-1&layout=workspace'), { pathname: '/pcr/requests', search: 'id=REQ-1', hash: '' })
  assert.deepEqual(go('/pcr/messages?layout=workspace&with=Inves%20Dept'), { pathname: '/pcr/messages', search: 'with=Inves+Dept', hash: '' })
  // Paths keep their spelling; routes match them without regard to case or a trailing slash.
  assert.deepEqual(go('/PCR/Requests/?a=1&layout=workspace'), { pathname: '/PCR/Requests/', search: 'a=1', hash: '' })
  // The report pages have no Workspace any more either.
  assert.deepEqual(go('/pcr?layout=workspace'), { pathname: '/pcr', search: '', hash: '' })
  assert.deepEqual(go('/pcr/reports?layout=workspace&range=week#detail'), { pathname: '/pcr/reports', search: 'range=week', hash: '#detail' })
  // A report opened on the old Daily report page opens in Submitted reports, layout or not.
  assert.deepEqual(go('/pcr?layout=workspace&id=PCR-0001#detail'), { pathname: '/pcr/reports', search: '?id=PCR-0001', hash: '#detail' })
  assert.deepEqual(go('/pcr?id=PCR-0001&foo=1'), { pathname: '/pcr/reports', search: '?id=PCR-0001&foo=1', hash: '' })
  // Current links stay where they are.
  assert.equal(go('/pcr'), null)
  assert.equal(go('/pcr/documents'), null)
  assert.equal(go('/pcr/reports?id=PCR-0001'), null)
})
