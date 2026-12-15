// Regression tests for the Admin Home review fixes (Phase 2.1). The browser here is pretended to be
// in Los Angeles: every answer must still follow the station's Asia/Manila clock.
process.env.TZ = 'America/Los_Angeles'

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterCounts, filterRows, requestRows } from '../src/pages/admin/utils/homeRequests.js'
import {
  activeShifts, dutyRows, fmtAgoAt, fmtDueAt, fmtStationDate, greeting, onDutyNow, stationHour, weekStartOf,
} from '../src/pages/admin/utils/stationTime.js'

// Manila is UTC+8 with no daylight saving, so a Manila wall time is easy to build.
const manila = (key, hh, mm = 0) => new Date(`${key}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+08:00`)

const shifts = [
  { id: 'alpha', name: 'Batch Alpha', start: 6, end: 14 },
  { id: 'charlie', name: 'Batch Charlie', start: 22, end: 6 },
]
const schedules = [{
  id: 's1', start: '2026-12-01', end: '2026-12-31', shifts,
  days: {
    '2026-12-14': { alpha: ['a1'], charlie: ['n1', 'n2'] },
    '2026-12-15': { alpha: ['a1', 'n2'], charlie: ['n3'] },
  },
}]
const mark = (status) => ({ status })
const attendance = {
  '2026-12-14': { a1: mark('on-duty'), n1: mark('on-duty'), n2: mark('on-duty') },
  '2026-12-15': { a1: mark('on-duty'), n2: mark('on-duty'), n3: mark('on-duty') },
}

// ---------- (1) On duty now ----------

test('after midnight the overnight batch on duty is last night’s crew, read from last night’s roll call', () => {
  const now = manila('2026-12-15', 3)
  assert.deepEqual(activeShifts(schedules, now).map(({ shift, date }) => [shift.id, date]), [['charlie', '2026-12-14']])
  // n1 and n2 are on last night's Charlie; n3 is tonight's crew and has not started.
  assert.equal(onDutyNow(schedules, attendance, now), 2)
})

test('marked on duty but on a shift that is not running does not count', () => {
  // 3 PM: Alpha ended at 2 PM, Charlie starts at 10 PM.
  assert.equal(onDutyNow(schedules, attendance, manila('2026-12-15', 15)), 0)
})

test('a person on two running shifts is counted once', () => {
  // 5:30 AM is not a real overlap in this schedule, so make one: Alpha starting at 5.
  const overlap = [{ ...schedules[0], shifts: [{ ...shifts[0], start: 5 }, shifts[1]] }]
  // n2 is on last night's Charlie and today's Alpha, both running at 5:30 AM.
  assert.equal(onDutyNow(overlap, attendance, manila('2026-12-15', 5, 30)), 3) // a1, n1, n2 once
})

test('tonight’s overnight batch starts at its start time on today’s roster', () => {
  const now = manila('2026-12-15', 22, 30)
  assert.deepEqual(activeShifts(schedules, now).map(({ shift, date }) => [shift.id, date]), [['charlie', '2026-12-15']])
  assert.equal(onDutyNow(schedules, attendance, now), 1)
})

// ---------- Consecutive schedules that reuse a batch id ----------

// Schedule A ends Dec 14; schedule B starts Dec 15 and reuses "charlie" with other hours and crew.
const before = { id: 'A', start: '2026-12-01', end: '2026-12-14', shifts: [{ id: 'charlie', name: 'Batch Charlie', start: 22, end: 6 }], days: { '2026-12-14': { charlie: ['n1', 'n2'] } } }
const nextSched = (charlie) => ({ id: 'B', start: '2026-12-15', end: '2026-12-31', shifts: [{ id: 'charlie', name: 'Batch Charlie', ...charlie }], days: { '2026-12-15': { charlie: ['n2', 'n3'] } } })
const row = (rows) => rows.map(({ shift, date, crew }) => [shift.start, shift.end, date, crew])

test('after a schedule change, last night’s batch keeps schedule A’s hours and roster', () => {
  const pair = [before, nextSched({ start: 20, end: 4 })]
  assert.deepEqual(row(dutyRows(pair, manila('2026-12-15', 3))), [[22, 6, '2026-12-14', ['n1', 'n2']]])
  // n1 and n2 are on last night's roster; n3 is only on tonight's.
  const marks = { '2026-12-14': { n1: mark('on-duty'), n2: mark('on-duty') }, '2026-12-15': { n3: mark('on-duty') } }
  assert.equal(onDutyNow(pair, marks, manila('2026-12-15', 3)), 2)
})

test('a longer shift tonight does not stretch last night’s shorter one', () => {
  // Last night ran 10 PM–4 AM; tonight's copy runs to 6 AM. At 5 AM last night's is over.
  const pair = [{ ...before, shifts: [{ ...before.shifts[0], end: 4 }] }, nextSched({ start: 22, end: 6 })]
  const now = manila('2026-12-15', 5)
  assert.deepEqual(activeShifts(pair, now), [])
  assert.deepEqual(row(dutyRows(pair, now)), [[22, 6, '2026-12-15', ['n2', 'n3']]])
})

test('a shorter shift tonight does not cut last night’s longer one short', () => {
  const pair = [before, nextSched({ start: 20, end: 4 })]
  assert.deepEqual(row(dutyRows(pair, manila('2026-12-15', 5, 59))), [[22, 6, '2026-12-14', ['n1', 'n2']]])
  assert.deepEqual(row(dutyRows(pair, manila('2026-12-15', 6))), [[20, 4, '2026-12-15', ['n2', 'n3']]])
})

test('last night’s batch shows until it ends even when the new schedule drops it', () => {
  const pair = [before, { ...nextSched({ start: 20, end: 4 }), shifts: [{ id: 'alpha', name: 'Batch Alpha', start: 6, end: 14 }], days: {} }]
  assert.deepEqual(dutyRows(pair, manila('2026-12-15', 3)).map((r) => [r.shift.id, r.date]), [['alpha', '2026-12-15'], ['charlie', '2026-12-14']])
  assert.deepEqual(dutyRows(pair, manila('2026-12-15', 6)).map((r) => r.shift.id), ['alpha'])
})

// ---------- (2) Prioritized request filters ----------

const NOW = manila('2026-12-15', 10) // a Tuesday
const req = (id, due, extra = {}) => ({ id, due: due.toISOString(), status: 'pending', urgent: false, ...extra })
const requests = [
  req('overdue-yesterday', manila('2026-12-14', 17)),
  req('overdue-this-morning', manila('2026-12-15', 9)),
  req('today', manila('2026-12-15', 15)),
  req('thursday', manila('2026-12-17', 17)),
  req('sunday', manila('2026-12-20', 23, 30)),
  req('next-monday', manila('2026-12-21', 9)),
  req('closed', manila('2026-12-16', 9), { status: 'released' }),
]

test('overdue and due today never count the same request twice', () => {
  const counts = filterCounts(requestRows(requests, NOW))
  assert.deepEqual(counts, { all: 6, overdue: 2, today: 1, week: 3 })
  const ids = (filter) => filterRows(requestRows(requests, NOW), filter).map((r) => r.request.id)
  assert.deepEqual(ids('overdue'), ['overdue-yesterday', 'overdue-this-morning'])
  assert.deepEqual(ids('today'), ['today'])
})

test('this week runs Monday to Sunday in Manila and leaves out what is overdue', () => {
  const ids = filterRows(requestRows(requests, NOW), 'week').map((r) => r.request.id)
  assert.deepEqual(ids, ['today', 'thursday', 'sunday']) // Sunday 11:30 PM Manila is still this week
  assert.equal(weekStartOf('2026-12-20'), '2026-12-14') // Sunday belongs to the week that began Monday
  assert.equal(weekStartOf('2026-12-14'), '2026-12-14')
})

// ---------- (3) Asia/Manila everywhere ----------

test('station hour, date and greeting follow Manila, not the browser', () => {
  const lateUtc = new Date('2026-12-14T23:30:00Z') // 3:30 PM in Los Angeles, 7:30 AM Dec 15 in Manila
  assert.equal(stationHour(lateUtc), 7.5)
  assert.equal(greeting(lateUtc), 'Good morning')
  assert.match(fmtStationDate(lateUtc), /Tuesday, December 15, 2026/)
  assert.equal(greeting(manila('2026-12-15', 18, 5)), 'Good evening')
})

test('due dates and upload times use the Manila calendar around midnight', () => {
  const justAfterMidnight = manila('2026-12-16', 0, 10)
  assert.equal(fmtDueAt(manila('2026-12-15', 23, 50).toISOString(), justAfterMidnight), 'Yesterday')
  assert.match(fmtDueAt(manila('2026-12-16', 15).toISOString(), justAfterMidnight), /^Today, 3:00/)
  assert.equal(fmtDueAt(manila('2026-12-17', 8).toISOString(), justAfterMidnight), 'Tomorrow')
  assert.equal(fmtAgoAt(manila('2026-12-15', 23, 0).toISOString(), justAfterMidnight), 'Yesterday')
  assert.equal(fmtAgoAt(manila('2026-12-16', 0, 0).toISOString(), justAfterMidnight), '10 min ago')
})
