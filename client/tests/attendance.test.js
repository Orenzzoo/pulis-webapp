import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDays, countStatuses, dayKey, isValidKey, NOT_MARKED, statusOn, summarizeTodayAttendance } from '../src/pages/admin/utils/attendance.js'
import { adminReducer } from '../src/pages/admin/store/reducer.js'

test('the day key is the Manila date, not the UTC date', () => {
  // 17:30 UTC on Dec 7 is 1:30 AM on Dec 8 in Manila (UTC+8)
  assert.equal(dayKey(new Date('2026-12-07T17:30:00Z')), '2026-12-08')
  assert.equal(dayKey(new Date('2026-12-07T15:59:00Z')), '2026-12-07')
})

test('adding days crosses month and year ends', () => {
  assert.equal(addDays('2026-11-30', 1), '2026-12-01')
  assert.equal(addDays('2027-01-01', -1), '2026-12-31')
})

test('only real dates are valid keys', () => {
  assert.equal(isValidKey('2026-12-07'), true)
  assert.equal(isValidKey('2026-02-30'), false)
  assert.equal(isValidKey('garbage'), false)
  assert.equal(isValidKey(null), false)
})

test('people without an entry count as not marked', () => {
  const people = [{ id: 'A' }, { id: 'B' }, { id: 'C' }]
  const attendance = { '2026-12-07': { A: { status: 'absent' }, B: { note: 'note only' } } }
  assert.equal(statusOn(attendance, '2026-12-07', 'A'), 'absent')
  assert.equal(statusOn(attendance, '2026-12-07', 'B'), 'not-marked')
  const counts = countStatuses(attendance, '2026-12-07', people)
  assert.equal(counts.absent, 1)
  assert.equal(counts['not-marked'], 2)
  assert.equal(counts['on-duty'], 0)
})

test('marking records who and when, and keeps the note when only the status changes', () => {
  let state = { attendance: {} }
  state = adminReducer(state, { type: 'attendance/mark', date: 'D', personnelId: 'A', note: 'Sick', by: 'X', at: 't1' })
  state = adminReducer(state, { type: 'attendance/mark', date: 'D', personnelId: 'A', status: 'absent', by: 'Y', at: 't2' })
  assert.deepEqual(state.attendance.D.A, { status: 'absent', note: 'Sick', markedBy: 'Y', markedAt: 't2' })
})

test('mark all on duty skips people who already have a status', () => {
  const state = { attendance: { D: { A: { status: 'awol', note: '', markedBy: 'X', markedAt: 't0' }, B: { note: 'late' } } } }
  const next = adminReducer(state, { type: 'attendance/markAll', date: 'D', personnelIds: ['A', 'B', 'C'], status: 'on-duty', by: 'Y', at: 't1' })
  assert.equal(next.attendance.D.A.status, 'awol')
  assert.equal(next.attendance.D.A.markedBy, 'X')
  assert.deepEqual(next.attendance.D.B, { note: 'late', status: 'on-duty', markedBy: 'Y', markedAt: 't1' })
  assert.equal(next.attendance.D.C.status, 'on-duty')
})

test('summarizeTodayAttendance skips unscheduled officers from notMarked', () => {
  const noSchedule = [
    { id: '1', shiftId: null, status: NOT_MARKED },
    { id: '2', shiftId: null, status: NOT_MARKED },
  ]
  assert.deepEqual(summarizeTodayAttendance(noSchedule), {
    total: 2,
    onDuty: 0,
    absent: 0,
    awol: 0,
    notMarked: 0,
  })

  const mixed = [
    { id: '1', shiftId: 's1', status: 'on-duty' },
    { id: '2', shiftId: 's1', status: 'absent' },
    { id: '3', shiftId: 's1', status: 'awol' },
    { id: '4', shiftId: 's1', status: NOT_MARKED },
    { id: '5', shiftId: null, status: NOT_MARKED },
  ]
  assert.deepEqual(summarizeTodayAttendance(mixed), {
    total: 5,
    onDuty: 1,
    absent: 1,
    awol: 1,
    notMarked: 1,
  })
})
