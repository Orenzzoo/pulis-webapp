// Attendance status filter (PR #18's correction): rows follow current attendance, people changed
// during this roll call stay listed until the filter changes, and clearing the filter forgets
// them. Fictional roster.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { filteredCrew, keepOnChange, NOT_MARKED } from '../src/pages/admin/utils/attendance.js'

const DATE = '2026-12-16'
const crew = [{ id: 'P-1' }, { id: 'P-2' }, { id: 'P-3' }]
const ids = (rows) => rows.map((p) => p.id)
const roll = (statuses) => ({ [DATE]: Object.fromEntries(Object.entries(statuses).map(([id, status]) => [id, { status }])) })

test('without a filter everyone is listed', () => {
  assert.deepEqual(ids(filteredCrew(crew, roll({}), DATE, null)), ['P-1', 'P-2', 'P-3'])
})

test('a filter lists who has that status now, including records that arrive later', () => {
  assert.deepEqual(ids(filteredCrew(crew, roll({}), DATE, 'present')), [])
  // Live data finishes loading after the deep link opened.
  assert.deepEqual(ids(filteredCrew(crew, roll({ 'P-2': 'present' }), DATE, 'present')), ['P-2'])
})

test('someone changed away from the filtered status stays listed for this roll call', () => {
  let attendance = roll({})
  const kept = keepOnChange([], attendance, DATE, NOT_MARKED, ['P-1'])
  attendance = roll({ 'P-1': 'present' })
  assert.deepEqual(ids(filteredCrew(crew, attendance, DATE, NOT_MARKED, kept)), ['P-1', 'P-2', 'P-3'])
  // Marking everyone keeps the whole batch in view too.
  const all = keepOnChange(kept, attendance, DATE, NOT_MARKED, ['P-2', 'P-3'])
  assert.deepEqual(all, ['P-1', 'P-2', 'P-3'])
  assert.deepEqual(ids(filteredCrew(crew, roll({ 'P-1': 'present', 'P-2': 'present', 'P-3': 'present' }), DATE, NOT_MARKED, all)), ['P-1', 'P-2', 'P-3'])
})

test('only people leaving the filtered status are kept', () => {
  const attendance = roll({ 'P-1': 'present', 'P-2': 'absent' })
  assert.deepEqual(keepOnChange([], attendance, DATE, 'present', ['P-2']), [])
  assert.deepEqual(keepOnChange([], attendance, DATE, 'present', ['P-1']), ['P-1'])
  assert.deepEqual(keepOnChange(['P-1'], attendance, DATE, 'present', ['P-1']), ['P-1'])
  assert.deepEqual(keepOnChange([], attendance, DATE, null, ['P-1']), [])
})

test('clearing the filter and choosing it again starts from current attendance', () => {
  // Same sequence as AttendancePage: kept is tied to the filter key and reset when it changes.
  let kept = { key: null, ids: [] }
  const showFor = (filter, attendance) => {
    const key = filter ? `${DATE}|alpha|${filter}` : null
    if (kept.key !== key) kept = { key, ids: [] }
    return ids(filteredCrew(crew, attendance, DATE, filter, kept.ids))
  }

  let attendance = roll({ 'P-1': 'absent' })
  assert.deepEqual(showFor('absent', attendance), ['P-1'])
  kept = { ...kept, ids: keepOnChange(kept.ids, attendance, DATE, 'absent', ['P-1']) }
  attendance = roll({ 'P-1': 'present' })
  assert.deepEqual(showFor('absent', attendance), ['P-1'], 'stays while the filter is on')

  assert.deepEqual(showFor(null, attendance), ['P-1', 'P-2', 'P-3'])
  assert.deepEqual(showFor('absent', attendance), [], 'reselecting shows only who is absent now')

  attendance = roll({ 'P-1': 'present', 'P-3': 'absent' })
  assert.deepEqual(showFor('absent', attendance), ['P-3'], 'rows update as attendance changes')
})

test('AttendancePage resets what it keeps whenever the filter, date or batch changes', () => {
  const source = readFileSync(new URL('../src/pages/admin/AttendancePage.jsx', import.meta.url), 'utf8')
  assert.match(source, /if \(kept\.key !== filterKey\) setKept\(\{ key: filterKey, ids: \[\] \}\)/)
  assert.match(source, /filteredCrew\(crew, attendance, date, filter, keptIds\)/)
  assert.doesNotMatch(source, /picked/)
})
