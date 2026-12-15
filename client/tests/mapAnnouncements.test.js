import { test } from 'node:test'
import assert from 'node:assert/strict'
import { annCode, mapAnnouncements } from '../src/announcements/mapAnnouncements.js'

test('annCode pads numbers to 4 digits', () => {
  assert.equal(annCode(1), 'ANN-0001')
  assert.equal(annCode(42), 'ANN-0042')
})

test('mapAnnouncements normalizes all vs targeted audiences, read receipts, and newest-first order', () => {
  const rows = [
    {
      id: 'uuid-1',
      ann_no: 1,
      title: 'Older notice',
      body: 'Body 1',
      priority: 'normal',
      audience_all: true,
      posted_by_name: 'PCol Chief',
      posted_at: '2026-12-10T08:00:00Z',
      audiences: [],
      reads: [
        { read_at: '2026-12-10T09:00:00Z', read_by_name: 'PSSg Admin Staff', department: { name: 'Admin Dept' } },
      ],
    },
    {
      id: 'uuid-2',
      ann_no: 2,
      title: 'Urgent briefing',
      body: 'Body 2',
      priority: 'urgent',
      audience_all: false,
      posted_by_name: '',
      poster: { rank: 'PCol', first_name: 'Station', last_name: 'Chief' },
      posted_at: '2026-12-14T08:00:00Z',
      audiences: [{ department: { name: 'Operations Dept' } }, { department: { name: 'PCR Dept' } }],
      reads: [],
    },
  ]

  const mapped = mapAnnouncements(rows)
  assert.deepEqual(mapped.map((a) => a.id), ['ANN-0002', 'ANN-0001'])
  assert.deepEqual(mapped[0].audience, ['Operations Dept', 'PCR Dept'])
  assert.equal(mapped[0].postedBy, 'PCol Station Chief')
  assert.equal(mapped[0].priority, 'urgent')
  assert.equal(mapped[1].audience, 'all')
  assert.deepEqual(mapped[1].readBy, {
    'Admin Dept': { at: '2026-12-10T09:00:00Z', by: 'PSSg Admin Staff' },
  })
})
