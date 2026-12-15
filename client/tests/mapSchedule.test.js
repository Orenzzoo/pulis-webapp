import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  mapDefaultShifts,
  mapPersonnelRows,
  mapSchedules,
  schedCode,
  serializeDaysForRpc,
} from '../src/schedule/mapSchedule.js'

describe('mapSchedule', () => {
  it('formats schedule display codes', () => {
    assert.equal(schedCode(1), 'SCH-001')
    assert.equal(schedCode(42), 'SCH-042')
  })

  it('maps active personnel rows using badge_no as display id and preserves dbId', () => {
    const rows = [
      {
        id: 'uuid-2',
        badge_no: 'MOCK-002',
        rank: 'PMSg',
        first_name: 'Ops',
        last_name: 'Staff',
        unit: 'Patrol Unit',
        is_active: true,
        department: { name: 'Operations Dept' },
        batch: { code: 'alpha' },
      },
      {
        id: 'uuid-1',
        badge_no: 'MOCK-001',
        rank: 'PSSg',
        first_name: 'Admin',
        last_name: 'Staff',
        unit: 'Admin Unit',
        is_active: true,
        department: [{ name: 'Admin Dept' }],
        batch: [{ code: 'bravo' }],
      },
      {
        id: 'uuid-off',
        badge_no: 'MOCK-099',
        rank: 'Pat',
        first_name: 'Inactive',
        last_name: 'Officer',
        unit: 'TOC Unit',
        is_active: false,
      },
    ]

    const mapped = mapPersonnelRows(rows)
    assert.equal(mapped.length, 2)
    assert.deepEqual(mapped[0], {
      id: 'MOCK-001',
      dbId: 'uuid-1',
      rank: 'PSSg',
      name: 'Admin Staff',
      unit: 'Admin Dept',
      shiftId: 'bravo',
    })
    assert.equal(mapped[1].id, 'MOCK-002')
  })

  it('maps default shift templates sorted by start hour', () => {
    const shifts = mapDefaultShifts([
      { code: 'charlie', name: 'Charlie Shift', start_hour: 22, end_hour: 6, color: '#4f46e5' },
      { code: 'alpha', name: 'Alpha Shift', start_hour: 6, end_hour: 14, color: '#2563eb' },
    ])
    assert.deepEqual(shifts.map((s) => s.id), ['alpha', 'charlie'])
  })

  it('maps duty schedules with ordered shifts, prefilled dates, and display personnel ids', () => {
    const personnel = [
      { id: 'MOCK-001', dbId: 'uuid-1' },
      { id: 'MOCK-002', dbId: 'uuid-2' },
    ]
    const rows = [
      {
        id: 'sched-uuid-1',
        sched_no: 3,
        title: 'Duty schedule Dec 1–15',
        start_date: '2026-12-01',
        end_date: '2026-12-15',
        updated_by_name: 'PMSg Ops Staff',
        updated_at: '2026-12-01T01:00:00Z',
        shifts: [
          { code: 'bravo', name: 'Bravo Shift', start_hour: 14, end_hour: 22, color: '#0891b2', position: 2 },
          { code: 'alpha', name: 'Alpha Shift', start_hour: 6, end_hour: 14, color: '#2563eb', position: 1 },
        ],
        assignments: [
          { duty_date: '2026-12-01', shift_code: 'alpha', personnel_id: 'uuid-2' },
          { duty_date: '2026-12-01', shift_code: 'alpha', personnel_id: 'uuid-1' },
          { duty_date: '2026-12-02', shift_code: 'bravo', personnel_id: 'uuid-2' },
          { duty_date: '2026-12-02', shift_code: 'alpha', personnel_id: 'uuid-unknown' },
        ],
      },
    ]

    const [sched] = mapSchedules(rows, personnel)
    assert.equal(sched.id, 'SCH-003')
    assert.equal(sched.dbId, 'sched-uuid-1')
    assert.deepEqual(sched.shifts.map((s) => s.id), ['alpha', 'bravo'])
    assert.equal(Object.keys(sched.days).length, 15)
    assert.deepEqual(sched.days['2026-12-01'].alpha, ['MOCK-001', 'MOCK-002'])
    assert.deepEqual(sched.days['2026-12-01'].bravo, [])
    assert.deepEqual(sched.days['2026-12-02'].bravo, ['MOCK-002'])
    assert.deepEqual(sched.days['2026-12-02'].alpha, [])
  })

  it('serializes display personnel ids back to UUIDs for save_duty_schedule RPC', () => {
    const personnel = [
      { id: 'MOCK-001', dbId: 'uuid-1' },
      { id: 'MOCK-002', dbId: 'uuid-2' },
    ]
    const rpcDays = serializeDaysForRpc(
      {
        '2026-12-01': { alpha: ['MOCK-001', 'MOCK-002', 'MISSING'], bravo: [] },
        '2026-12-02': { alpha: [], bravo: [] },
      },
      personnel,
    )
    assert.deepEqual(rpcDays, {
      '2026-12-01': { alpha: ['uuid-1', 'uuid-2'] },
    })
  })
})
