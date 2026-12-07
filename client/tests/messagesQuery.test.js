import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withConversation } from '../src/pages/department/utils/records.js'
import { cameFromWorkspace } from '../src/utils/workspaceNavigation.js'

const q = (search) => new URLSearchParams(search)

test('opening a conversation keeps the way back to the workspace', () => {
  const next = withConversation(q('from=workspace'), 'PCR Dept')
  assert.equal(next.toString(), 'from=workspace&with=PCR+Dept')
  assert.equal(cameFromWorkspace(next), true)
})

test('switching conversations replaces only `with` and keeps repeated parameters', () => {
  const next = withConversation(q('from=workspace&foo=1&foo=2&with=PCR+Dept'), 'Admin Dept')
  assert.deepEqual(next.getAll('with'), ['Admin Dept'])
  assert.deepEqual(next.getAll('foo'), ['1', '2'])
  assert.equal(next.get('from'), 'workspace')
})

test('leaving a conversation removes only `with`', () => {
  const next = withConversation(q('from=workspace&foo=1&foo=2&with=PCR+Dept'), null)
  assert.equal(next.toString(), 'from=workspace&foo=1&foo=2')
  assert.equal(cameFromWorkspace(next), true)
})

test('a Classic visit never gains the workspace marker', () => {
  assert.equal(withConversation(q(''), 'PCR Dept').toString(), 'with=PCR+Dept')
  assert.equal(withConversation(q('with=PCR+Dept'), null).toString(), '')
  assert.equal(cameFromWorkspace(withConversation(q(''), 'PCR Dept')), false)
})

test('the input query is not changed', () => {
  const current = q('from=workspace&with=PCR+Dept')
  withConversation(current, 'Admin Dept')
  assert.equal(current.toString(), 'from=workspace&with=PCR+Dept')
})
