import assert from 'node:assert/strict'
import { test } from 'node:test'
import { messagesReducer } from '../src/messages/reducer.js'
import {
  attachableDocuments, conversationsFor, deptColor, deptInitials, formatTypingLabel, groupByDay, isImage, isSeen,
  preview, searchMessages, splitHighlight, threadKey, totalUnread, unreadIn,
} from '../src/utils/messages.js'
import { findNewIncoming } from '../src/utils/notifications.js'

const msg = (from, at, extra = {}) => ({ id: at, from, sender: `${from} person`, at, body: 'hi', attachments: [], ...extra })

test('thread key is the same from either side', () => {
  assert.equal(threadKey('PCR Dept', 'Admin Dept'), threadKey('Admin Dept', 'PCR Dept'))
})

test('unread counts only the other side, after last read', () => {
  const thread = {
    departments: ['A', 'B'],
    messages: [msg('B', '2026-12-01T01:00:00Z'), msg('A', '2026-12-01T02:00:00Z'), msg('B', '2026-12-01T03:00:00Z')],
    lastRead: { A: '2026-12-01T02:00:00Z' },
  }
  assert.equal(unreadIn(thread, 'A'), 1)
  assert.equal(unreadIn(thread, 'B'), 1) // B never opened it; A's one message is unread
  assert.equal(unreadIn(undefined, 'A'), 0)
  assert.equal(totalUnread({ [threadKey('A', 'B')]: thread }, 'A'), 1)
  assert.equal(totalUnread({ [threadKey('A', 'B')]: thread }, 'C'), 0)
})

test('sending adds the message and marks the sender caught up', () => {
  const key = threadKey('A', 'B')
  const state = messagesReducer({ threads: {} }, { type: 'message/send', key, departments: ['A', 'B'], message: msg('A', '2026-12-01T05:00:00Z') })
  assert.equal(state.threads[key].messages.length, 1)
  assert.equal(unreadIn(state.threads[key], 'A'), 0)
  assert.equal(unreadIn(state.threads[key], 'B'), 1)
})

test('reading clears unread for that department only', () => {
  const key = threadKey('A', 'B')
  const start = { threads: { [key]: { departments: ['A', 'B'], messages: [msg('B', '2026-12-01T05:00:00Z')], lastRead: {} } } }
  const state = messagesReducer(start, { type: 'thread/read', key, dept: 'A', at: '2026-12-01T06:00:00Z' })
  assert.equal(unreadIn(state.threads[key], 'A'), 0)
  assert.equal(messagesReducer(start, { type: 'thread/read', key: 'missing', dept: 'A', at: 'x' }), start)
})

test('every other department gets a row, latest conversation first', () => {
  const threads = {
    [threadKey('A', 'B')]: { departments: ['A', 'B'], messages: [msg('B', '2026-12-01T01:00:00Z')], lastRead: {} },
    [threadKey('A', 'C')]: { departments: ['A', 'C'], messages: [msg('C', '2026-12-02T01:00:00Z')], lastRead: {} },
  }
  const rows = conversationsFor(threads, ['A', 'D', 'B', 'C'], 'A')
  assert.deepEqual(rows.map((r) => r.dept), ['C', 'B', 'D'])
  assert.equal(rows[2].last, null)
})

test('preview marks own messages and attachment-only messages', () => {
  assert.equal(preview(null, 'A'), 'No messages yet')
  assert.equal(preview(msg('A', 'x', { body: 'line one\nline two' }), 'A'), 'You: line one')
  assert.equal(preview(msg('B', 'x', { body: '', attachments: [{}, {}] }), 'A'), 'Sent 2 attachments')
})

test('grouping repeats the sender only after a change or a pause', () => {
  const days = groupByDay([
    msg('A', '2026-12-01T01:00:00Z'),
    msg('A', '2026-12-01T01:05:00Z'),
    msg('A', '2026-12-01T01:30:00Z'),
    msg('B', '2026-12-01T01:31:00Z'),
    msg('B', '2026-12-03T01:31:00Z'),
  ])
  assert.equal(days.length, 2)
  assert.deepEqual(days[0].items.map((m) => m.showMeta), [true, false, true, true])
  assert.equal(days[1].items[0].showMeta, true)
})

test('departments can attach their own and released documents; Admin any', () => {
  const documents = [{ id: 'D1', department: 'PCR Dept' }, { id: 'D2', department: 'Admin Dept' }, { id: 'D3', department: 'Admin Dept' }]
  const requests = [{ department: 'PCR Dept', documentId: 'D2' }, { department: 'Inves Dept', documentId: 'D3' }]
  assert.deepEqual(attachableDocuments(documents, requests, 'PCR Dept').map((d) => d.id), ['D1', 'D2'])
  assert.equal(attachableDocuments(documents, requests, 'Admin Dept').length, 3)
})

test('department avatars: stable colour and two-letter initials', () => {
  assert.equal(deptColor('PCR Dept'), deptColor('PCR Dept'))
  assert.equal(deptInitials('Police Clearance Dept'), 'PC')
  assert.equal(deptInitials('TOC Dept'), 'TO')
  assert.equal(deptInitials('Office of the Chief'), 'OC')
})

test('a sent message is seen once the other side read past it', () => {
  const m = { at: '2026-12-01T05:00:00Z' }
  assert.equal(isSeen(m, { lastRead: { B: '2026-12-01T06:00:00Z' } }, 'B'), true)
  assert.equal(isSeen(m, { lastRead: { B: '2026-12-01T04:00:00Z' } }, 'B'), false)
  assert.equal(isSeen(m, { lastRead: {} }, 'B'), false)
})

test('photos are told apart from other files', () => {
  assert.equal(isImage({ name: 'scene.JPG', type: '' }), true)
  assert.equal(isImage({ name: 'x', type: 'image/png' }), true)
  assert.equal(isImage({ name: 'memo.pdf', type: 'application/pdf' }), false)
  assert.equal(isImage(null), false)
  const photo = { kind: 'file', name: 'a.jpg', type: 'image/jpeg' }
  assert.equal(preview({ from: 'B', body: '', attachments: [photo] }, 'A'), 'Sent a photo')
  assert.equal(preview({ from: 'A', body: '', attachments: [photo, photo] }, 'A'), 'You: Sent 2 photos')
})

test('in-chat search matches body, sender, files, and shared documents', () => {
  const docs = [{ id: 'DOC-0001', title: 'Monthly Patrol Roster', refNo: 'MEMO-2026-09' }]
  const list = [
    msg('A', 't1', { body: 'Please review the roster', sender: 'PSSg Cruz' }),
    msg('B', 't2', { body: 'Attached below', attachments: [{ kind: 'file', name: 'shift_plan.pdf' }] }),
    msg('B', 't3', { body: '', attachments: [{ kind: 'document', documentId: 'DOC-0001' }] }),
  ]
  assert.deepEqual(searchMessages(list, '', docs), [])
  assert.deepEqual(searchMessages(list, 'roster', docs), ['t1', 't3'])
  assert.deepEqual(searchMessages(list, 'shift_plan', docs), ['t2'])
  assert.deepEqual(searchMessages(list, 'MEMO-2026', docs), ['t3'])
  assert.deepEqual(searchMessages(list, 'cruz', docs), ['t1'])
})

test('splitHighlight preserves original casing and handles repeated matches', () => {
  assert.deepEqual(splitHighlight('Alpha beta ALPHA', 'alpha'), [
    { text: 'Alpha', match: true },
    { text: ' beta ', match: false },
    { text: 'ALPHA', match: true },
  ])
  assert.deepEqual(splitHighlight('No hit', 'xyz'), [{ text: 'No hit', match: false }])
})

test('findNewIncoming returns only unseen messages from other departments, oldest first', () => {
  const kAB = threadKey('A', 'B')
  const kAC = threadKey('A', 'C')
  const prev = {
    [kAB]: { departments: ['A', 'B'], messages: [msg('B', '2026-12-01T01:00:00Z')], lastRead: {} },
  }
  const next = {
    [kAB]: {
      departments: ['A', 'B'],
      messages: [
        msg('B', '2026-12-01T01:00:00Z'),
        msg('A', '2026-12-01T02:00:00Z'), // own message -> ignored
        msg('B', '2026-12-01T04:00:00Z'),
      ],
      lastRead: {},
    },
    [kAC]: {
      departments: ['A', 'C'],
      messages: [msg('C', '2026-12-01T03:00:00Z')],
      lastRead: {},
    },
  }
  assert.deepEqual(findNewIncoming(prev, next, 'A').map((m) => [m.from, m.id]), [
    ['C', '2026-12-01T03:00:00Z'],
    ['B', '2026-12-01T04:00:00Z'],
  ])
  assert.deepEqual(findNewIncoming(null, next, 'A'), [])
})

test('formatTypingLabel formats sender name and handles blanks', () => {
  assert.equal(formatTypingLabel('PSSg Cruz'), 'PSSg Cruz is typing…')
  assert.equal(formatTypingLabel('  '), '')
  assert.equal(formatTypingLabel(null), '')
})
