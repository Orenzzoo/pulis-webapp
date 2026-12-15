import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapPcrReports, pcrCode } from '../src/pages/pcr/store/mapPcr.js'

test('pcrCode pads numbers to 4 digits', () => {
  assert.equal(pcrCode(3), 'PCR-0003')
})

test('mapPcrReports orders activities by position and reports newest date first', () => {
  const mapped = mapPcrReports([
    {
      id: 'r-1',
      pcr_no: 1,
      report_date: '2026-12-12',
      prepared_by: 'PCpl PCR Staff',
      noted_by: 'PCpt Chief',
      submitted_at: '2026-12-12T09:00:00Z',
      activities: [
        { position: 2, activity_time: '14:00', type: 'Barangay visitation', topic: 'Second', venue: 'Hall B', participants: '', personnel: [], details: '' },
        { position: 1, activity_time: '09:00', type: 'School lecture', topic: 'First', venue: 'School A', participants: '50 students', personnel: ['Pat One'], details: 'Done' },
      ],
    },
    {
      id: 'r-2',
      pcr_no: 2,
      report_date: '2026-12-14',
      prepared_by: 'PCpl PCR Staff',
      noted_by: '',
      submitted_at: '2026-12-14T08:00:00Z',
      activities: [
        { position: 1, activity_time: '10:00', type: 'Coordination meeting', topic: 'Meeting', venue: 'Station', participants: '', personnel: [], details: '' },
      ],
    },
  ])

  assert.deepEqual(mapped.map((r) => r.id), ['PCR-0002', 'PCR-0001'])
  assert.deepEqual(mapped[1].activities.map((a) => a.topic), ['First', 'Second'])
  assert.deepEqual(mapped[1].activities[0].personnel, ['Pat One'])
})
