import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  formatFiledLabel,
  issueCode,
  mapAttendanceRows,
  mapPersonnelIssues,
  toDbStatus,
  toUiStatus,
} from '../src/pages/admin/store/mapAttendance.js'

describe('mapAttendance', () => {
  it('converts between DB underscored statuses and UI hyphenated statuses', () => {
    assert.equal(toDbStatus('on-duty'), 'on_duty')
    assert.equal(toDbStatus('on-leave'), 'on_leave')
    assert.equal(toDbStatus('off-duty'), 'off_duty')
    assert.equal(toDbStatus('awol'), 'awol')
    assert.equal(toUiStatus('on_duty'), 'on-duty')
    assert.equal(toUiStatus('on_leave'), 'on-leave')
    assert.equal(toUiStatus('off_duty'), 'off-duty')
  })

  it('groups daily_status rows by date and personnel badge_no', () => {
    const personnel = [
      { id: 'MOCK-001', dbId: 'uuid-1' },
      { id: 'MOCK-002', dbId: 'uuid-2' },
    ]
    const mapped = mapAttendanceRows(
      [
        {
          personnel_id: 'uuid-1',
          date: '2026-12-15',
          status: 'on_duty',
          note: '',
          marked_by_name: 'PSSg Admin Staff',
          marked_at: '2026-12-15T01:00:00Z',
        },
        {
          personnel_id: 'uuid-2',
          date: '2026-12-15',
          status: 'on_leave',
          note: 'Sick leave',
          marked_by_name: '',
          marker: { rank: 'PSSg', first_name: 'Admin', last_name: 'Staff' },
          marked_at: '2026-12-15T01:05:00Z',
        },
        {
          personnel_id: 'uuid-missing',
          date: '2026-12-15',
          status: 'awol',
          note: '',
          marked_by_name: 'Admin',
          marked_at: '2026-12-15T01:10:00Z',
        },
      ],
      personnel,
    )

    assert.deepEqual(Object.keys(mapped['2026-12-15']), ['MOCK-001', 'MOCK-002'])
    assert.equal(mapped['2026-12-15']['MOCK-001'].status, 'on-duty')
    assert.equal(mapped['2026-12-15']['MOCK-002'].status, 'on-leave')
    assert.equal(mapped['2026-12-15']['MOCK-002'].note, 'Sick leave')
    assert.equal(mapped['2026-12-15']['MOCK-002'].markedBy, 'PSSg Admin Staff')
  })

  it('formats personnel_issues open rows with ISS codes, UI type labels, and relative filed dates', () => {
    assert.equal(issueCode(7), 'ISS-007')
    assert.equal(formatFiledLabel('2026-12-15T02:00:00+08:00', '2026-12-15'), 'Today')
    assert.equal(formatFiledLabel('2026-12-14T22:00:00+08:00', '2026-12-15'), 'Yesterday')

    const issues = mapPersonnelIssues(
      [
        { id: 'i1', issue_no: 1, type: 'violation', title: 'Uniform violation', status: 'open', filed_at: '2026-12-14T10:00:00+08:00' },
        { id: 'i2', issue_no: 2, type: 'awol', title: 'AWOL notice', status: 'open', filed_at: '2026-12-15T08:00:00+08:00' },
        { id: 'i3', issue_no: 3, type: 'leave', title: 'Old resolved', status: 'resolved', filed_at: '2026-12-15T09:00:00+08:00' },
      ],
      '2026-12-15',
    )

    assert.equal(issues.length, 2)
    assert.deepEqual(issues[0], {
      id: 'ISS-002',
      dbId: 'i2',
      title: 'AWOL notice',
      type: 'AWOL',
      filed: 'Today',
    })
    assert.deepEqual(issues[1], {
      id: 'ISS-001',
      dbId: 'i1',
      title: 'Uniform violation',
      type: 'Admin',
      filed: 'Yesterday',
    })
  })
})
