import assert from 'node:assert/strict'
import { test } from 'node:test'
import { announcementsReducer } from '../src/announcements/reducer.js'
import { audienceLabel, forDept, isFor, readStatus, unreadFor } from '../src/utils/announcements.js'

const DEPTS = ['A', 'B', 'C', 'D', 'E']
const ann = (id, audience, postedAt, readBy = {}) => ({ id, audience, postedAt, readBy })

test('an announcement reaches everyone or only the chosen departments', () => {
  assert.equal(isFor(ann('1', 'all', 'x'), 'C'), true)
  assert.equal(isFor(ann('2', ['A', 'B'], 'x'), 'C'), false)
  assert.equal(isFor(ann('2', ['A', 'B'], 'x'), 'B'), true)
})

test('a department sees its own, newest first, and what it has not read', () => {
  const list = [
    ann('old', 'all', '2026-12-01T00:00:00Z', { A: { at: 'x' } }),
    ann('new', ['A'], '2026-12-03T00:00:00Z'),
    ann('other', ['B'], '2026-12-04T00:00:00Z'),
  ]
  assert.deepEqual(forDept(list, 'A').map((a) => a.id), ['new', 'old'])
  assert.deepEqual(unreadFor(list, 'A').map((a) => a.id), ['new'])
})

test('marking read records the first reader once', () => {
  const state = { announcements: [ann('1', 'all', 'x')] }
  const once = announcementsReducer(state, { type: 'announcement/read', id: '1', dept: 'A', by: 'Ana', at: 't1' })
  const twice = announcementsReducer(once, { type: 'announcement/read', id: '1', dept: 'A', by: 'Ben', at: 't2' })
  assert.equal(twice, once)
  assert.deepEqual(twice.announcements[0].readBy.A, { at: 't1', by: 'Ana' })
})

test('read receipts and audience labels for the Chief', () => {
  const a = ann('1', ['A', 'C', 'E', 'D'], 'x', { C: { at: 't' } })
  assert.deepEqual(readStatus(a, DEPTS), { read: ['C'], unread: ['A', 'D', 'E'] })
  assert.equal(audienceLabel(a, DEPTS), '4 departments')
  assert.equal(audienceLabel(ann('2', ['B', 'A'], 'x'), DEPTS), 'A, B')
  assert.equal(audienceLabel(ann('3', 'all', 'x'), DEPTS), 'All departments')
})
