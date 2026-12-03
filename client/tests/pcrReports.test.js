import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  blankActivity,
  formToReport,
  matchesReportSearch,
  reportInRange,
  reportText,
  validateReport,
} from '../src/pages/pcr/utils/reports.js'

process.env.TZ = 'Asia/Manila'

const plain = (text) => text.replace(/\s(?=[AP]M)/g, ' ')
const station = { unit: 'TEST STATION', hashtags: ['#Test'] }

const activity = {
  ...blankActivity(),
  time: '14:00',
  type: 'Other',
  otherType: ' Clean-up drive ',
  topic: ' Community ',
  venue: ' Barangay hall ',
  personnel: ['Pat One'],
}
const form = { date: '2026-11-23', preparedBy: ' PCpl Sample ', notedBy: '', activities: [activity] }

test('the form is trimmed and "Other" takes the typed type', () => {
  const [a] = formToReport(form).activities
  assert.equal(a.type, 'Clean-up drive')
  assert.equal(a.topic, 'Community')
  assert.equal(a.venue, 'Barangay hall')
})

test('the group-chat text lists only the fields that were filled in', () => {
  const text = plain(reportText(formToReport(form), station))
  assert.ok(text.startsWith('PCR DAILY ACTIVITY REPORT\nTEST STATION\nNovember 23, 2026\n'))
  assert.ok(text.includes('1. Clean-up drive – Community'))
  assert.ok(text.includes('   Time: 2:00 PM'))
  assert.ok(text.includes('   Personnel: Pat One'))
  assert.ok(!text.includes('Participants:'))
  assert.ok(!text.includes('Noted by:'))
  assert.ok(text.endsWith('For info and reference.\n\n#Test'))
})

test('errors are keyed by activity position', () => {
  const errors = validateReport({ ...form, activities: [activity, blankActivity()] })
  assert.equal(errors['activities.0.venue'], false)
  assert.equal(errors['activities.1.type'], 'Pick a type')
  assert.equal(errors['activities.1.venue'], 'Required')
})

test('search reaches into activities', () => {
  const report = { id: 'PCR-1', ...formToReport(form) }
  assert.ok(matchesReportSearch(report, 'barangay'))
  assert.ok(matchesReportSearch(report, 'pat one'))
  assert.ok(!matchesReportSearch(report, 'nothing'))
})

test('week means Monday to today, month means this calendar month', (t) => {
  // Thursday, December 3, 2026
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T12:00:00+08:00') })
  const on = (date) => ({ date })
  assert.ok(reportInRange(on('2026-11-30'), 'week'), 'Monday of the same week')
  assert.ok(!reportInRange(on('2026-11-29'), 'week'), 'the Sunday before')
  assert.ok(reportInRange(on('2026-12-01'), 'month'))
  assert.ok(!reportInRange(on('2026-11-30'), 'month'))
  assert.ok(reportInRange(on('2020-01-01'), 'all'))
})
