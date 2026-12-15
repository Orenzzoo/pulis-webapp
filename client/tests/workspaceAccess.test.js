import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cameFromWorkspace, classicDestination, pageWorkspaceDestination, retiredWorkspaceRedirect, showsWorkspace, withoutWorkspace,
  workspaceEligible,
} from '../src/utils/workspaceNavigation.js'
import * as ops from '../src/pages/operations/utils/navigation.js'
import { opsWorkspaceDestination } from '../src/pages/operations/utils/reports.js'
import { CLASSIC_PAGES, NAV, RETIRED_WORKSPACE_PAGES, WORKSPACE_NAV } from '../src/pages/pcr/utils/navigation.js'
import { withId } from '../src/pages/pcr/utils/workspaceFocus.js'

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

test('only Operations and PCR still have a workspace; Admin\'s was retired', () => {
  for (const role of ['Operations', 'PCR']) assert.equal(workspaceEligible(role), true, role)
  for (const role of ['Admin', 'Chief', 'Logistics', 'Police Clearance', 'TOC', 'Inves', 'HRAU', 'WCPD', undefined]) {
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

test('PCR destinations stay under /pcr; Documents, Requests, Messages and Announcements open Concept B', () => {
  assert.ok(WORKSPACE_NAV.every((d) => d.to === '/pcr' || d.to.startsWith('/pcr/')))
  assert.deepEqual(WORKSPACE_NAV.filter((d) => d.classic).map((d) => d.to), Object.keys(CLASSIC_PAGES))
  assert.deepEqual(WORKSPACE_NAV.map((d) => d.to), NAV.map((d) => d.to))
  assert.deepEqual(WORKSPACE_NAV.map((d) => d.badge), NAV.map((d) => d.badge))
})

test('selecting and closing a PCR report changes only id', () => {
  const params = new URLSearchParams('layout=workspace&foo=1&foo=2')
  const open = withId(params, 'PCR-0001')
  assert.equal(open.toString(), 'layout=workspace&foo=1&foo=2&id=PCR-0001')
  assert.equal(withId(open, null).toString(), 'layout=workspace&foo=1&foo=2')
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

test('legacy Operations and PCR workspace links to Documents and Requests open Concept B', () => {
  const go = (url, pages) => { const u = new URL(url, 'http://x'); return retiredWorkspaceRedirect({ pathname: u.pathname, search: u.search, hash: u.hash }, pages) }
  assert.deepEqual(go('/operations/documents?layout=workspace&view=approvals&id=DOC-1#top', ops.RETIRED_WORKSPACE_PAGES),
    { pathname: '/operations/documents', search: 'view=approvals&id=DOC-1', hash: '#top' })
  assert.deepEqual(go('/OPERATIONS/Requests/?a=1&layout=workspace&a=2', ops.RETIRED_WORKSPACE_PAGES), { pathname: '/operations/requests', search: 'a=1&a=2', hash: '' })
  assert.deepEqual(go('/pcr/documents?layout=workspace', RETIRED_WORKSPACE_PAGES), { pathname: '/pcr/documents', search: '', hash: '' })
  assert.deepEqual(go('/pcr/requests?id=REQ-1&layout=workspace', RETIRED_WORKSPACE_PAGES), { pathname: '/pcr/requests', search: 'id=REQ-1', hash: '' })
  // Their report pages keep the workspace.
  assert.equal(go('/operations/reports?layout=workspace', ops.RETIRED_WORKSPACE_PAGES), null)
  assert.equal(go('/pcr?layout=workspace', RETIRED_WORKSPACE_PAGES), null)
  assert.equal(go('/pcr/documents', RETIRED_WORKSPACE_PAGES), null)
})

test('the Operations and PCR workspaces send Documents and Requests to Concept B, with a way back', () => {
  for (const { WORKSPACE_NAV: nav, CLASSIC_PAGES: pages, RETIRED_WORKSPACE_PAGES: retired } of [ops, { WORKSPACE_NAV, CLASSIC_PAGES, RETIRED_WORKSPACE_PAGES }]) {
    for (const path of retired) {
      assert.equal(nav.find((d) => d.to === path).classic, true, path)
      assert.ok(pages[path], path)
    }
  }
})
