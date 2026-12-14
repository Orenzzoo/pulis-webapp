import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filePaths, mapThreads } from '../src/messages/mapMessages.js'

const rows = [{
  id: 't1',
  dept_a: { name: 'HRAU Dept' },
  dept_b: [{ name: 'Admin Dept' }],
  reads: [{ last_read_at: '2026-12-09T02:00:00Z', department: { name: 'Admin Dept' } }],
  messages: [
    {
      id: 'm2', body: '', created_at: '2026-12-09T01:05:00Z', sender_name: 'PSSg Admin Staff', sender: { name: 'Admin Dept' },
      attachments: [
        { kind: 'document', document: { doc_no: 3 } },
        { kind: 'file', file_path: 'a/b/photo.png', file_name: 'photo.png', mime: 'image/png', size_bytes: 12 },
      ],
    },
    { id: 'm1', body: 'Hello', created_at: '2026-12-09T01:00:00Z', sender_name: 'PEMS Ana Aquino', sender: { name: 'HRAU Dept' }, attachments: [] },
  ],
}]

test('conversations come back keyed by department pair, oldest message first', () => {
  const threads = mapThreads(rows, new Map([['a/b/photo.png', 'https://signed']]))
  const t = threads['Admin Dept|HRAU Dept']
  assert.deepEqual(t.departments, ['HRAU Dept', 'Admin Dept'])
  assert.deepEqual(t.messages.map((m) => [m.id, m.from, m.sender]), [
    ['m1', 'HRAU Dept', 'PEMS Ana Aquino'],
    ['m2', 'Admin Dept', 'PSSg Admin Staff'],
  ])
  assert.deepEqual(t.lastRead, { 'Admin Dept': '2026-12-09T02:00:00Z' })
})

test('attachments become a document code or a signed file link', () => {
  const [doc, file] = mapThreads(rows, new Map([['a/b/photo.png', 'https://signed']]))['Admin Dept|HRAU Dept'].messages[1].attachments
  assert.deepEqual(doc, { kind: 'document', documentId: 'DOC-0003' })
  assert.equal(file.url, 'https://signed')
  assert.equal(file.type, 'image/png')
  assert.deepEqual(filePaths(rows), ['a/b/photo.png'])
})

test('a shared document the account can no longer see has no code', () => {
  const hidden = [{ ...rows[0], messages: [{ ...rows[0].messages[0], attachments: [{ kind: 'document', document: null }] }] }]
  assert.equal(mapThreads(hidden, new Map())['Admin Dept|HRAU Dept'].messages[0].attachments[0].documentId, null)
})
