import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assignmentsOn, copyCellToAll, daysBetween, fitDays, rangeProblem, scheduleOn, setCell, startingDays } from '../src/utils/schedule.js'

const dec1 = {
  id: 'A',
  title: 'Dec 1–15',
  start: '2026-12-01',
  end: '2026-12-15',
  shifts: [{ id: 'day' }, { id: 'night' }],
  days: { '2026-12-01': { day: ['P1', 'P2'], night: ['P3'] } },
}

test('a schedule covers 15 days to a month and may not overlap another', () => {
  assert.equal(rangeProblem('2026-12-16', '2026-12-31', [dec1]), '')
  assert.match(rangeProblem('2026-12-16', '2026-12-20', [dec1]), /at least 15 days/)
  assert.match(rangeProblem('2026-12-16', '2027-01-20', [dec1]), /at most one month/)
  assert.match(rangeProblem('2026-12-10', '2026-12-31', [dec1]), /Overlaps "Dec 1–15"/)
  assert.equal(rangeProblem('2026-12-01', '2026-12-15', [dec1], 'A'), '') // editing itself
  assert.equal(daysBetween('2026-12-30', '2027-01-02').length, 4)
})

test('each day says who is on which shift', () => {
  assert.equal(scheduleOn([dec1], '2026-12-15').id, 'A')
  assert.equal(scheduleOn([dec1], '2026-12-16'), undefined)
  assert.deepEqual(assignmentsOn([dec1], '2026-12-01'), { P1: 'day', P2: 'day', P3: 'night' })
})

test('putting someone on a shift takes them off the other one that day', () => {
  const days = setCell(dec1.days, '2026-12-01', 'night', ['P3', 'P1'])
  assert.deepEqual(days['2026-12-01'], { day: ['P2'], night: ['P3', 'P1'] })
  const all = copyCellToAll(days, ['2026-12-01', '2026-12-02'], '2026-12-01', 'night')
  assert.deepEqual(all['2026-12-02'].night, ['P3', 'P1'])
})

test('new and resized ranges carry the crew over', () => {
  const fresh = startingDays(['2026-12-16', '2026-12-17'], dec1.days['2026-12-01'])
  assert.deepEqual(fresh['2026-12-17'], { day: ['P1', 'P2'], night: ['P3'] })
  fresh['2026-12-16'].day.push('P9') // days are copies, not shared
  assert.deepEqual(fresh['2026-12-17'].day, ['P1', 'P2'])
  const fitted = fitDays(dec1.days, ['2026-11-30', '2026-12-01', '2026-12-02'])
  assert.deepEqual(Object.keys(fitted), ['2026-11-30', '2026-12-01', '2026-12-02'])
  assert.deepEqual(fitted['2026-12-02'], dec1.days['2026-12-01'])
})

test('editing a batch adds people every day, removes them everywhere, keeps days off', async () => {
  const { batchMembers, setBatch } = await import('../src/utils/schedule.js')
  const days = {
    d1: { day: ['P1', 'P2'], night: ['P3'] },
    d2: { day: ['P1'], night: ['P3', 'P4'] }, // P2 off on d2
  }
  assert.deepEqual(batchMembers(days, 'day').sort(), ['P1', 'P2'])
  const next = setBatch(days, ['d1', 'd2'], 'day', ['P2', 'P4'])
  assert.deepEqual(next.d1, { day: ['P2', 'P4'], night: ['P3'] })
  assert.deepEqual(next.d2, { day: ['P4'], night: ['P3'] }) // P2 keeps the day off, P4 moved over
})
