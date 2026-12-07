import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  activityHeading,
  blankActivity,
  blankReport,
  countInRange,
  errorSummary,
  filterReports,
  formToReport,
  hasPendingInput,
  invalidActivities,
  isDraftDirty,
  isDraftEmpty,
  matchesReportSearch,
  reportInRange,
  reportsSummary,
  reportText,
  sortedInRange,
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

const saved = (id, date, submittedAt, types) => ({
  id, date, submittedAt, preparedBy: 'PCpl Sample', notedBy: '',
  activities: types.map((type) => ({ ...blankActivity(), type, topic: `${type} topic`, venue: 'Hall' })),
})
const list = [
  saved('PCR-1', '2026-12-01', '2026-12-01T10:00:00Z', ['Seminar']),
  saved('PCR-2', '2026-12-02', '2026-12-02T09:00:00Z', ['Seminar', 'Barangay visit']),
  saved('PCR-3', '2026-12-02', '2026-12-02T11:00:00Z', ['Barangay visit']),
]

test('the list filters by activity type and search, newest date first, latest submitted first', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T12:00:00+08:00') })
  const seminars = filterReports(list, { type: 'Seminar', query: '' })
  assert.deepEqual(seminars.map((r) => r.id), ['PCR-1', 'PCR-2'])
  assert.deepEqual(sortedInRange(list, 'all').map((r) => r.id), ['PCR-3', 'PCR-2', 'PCR-1'])
  assert.deepEqual(filterReports(list, { type: '', query: 'barangay visit' }).map((r) => r.id), ['PCR-2', 'PCR-3'])
  assert.equal(countInRange(list, 'week'), 3)
  assert.equal(reportsSummary(sortedInRange(seminars, 'all')), '2 reports, 3 activities')
  assert.equal(reportsSummary([list[0]]), '1 report, 1 activity')
  assert.equal(reportsSummary([]), '0 reports, 0 activities')
})

test('an untouched or prefilled draft is empty and not dirty', () => {
  const start = blankReport('PCpl Sample', 'PLt Noted')
  assert.ok(isDraftEmpty(start))
  assert.ok(!isDraftDirty(start, start))
  const extra = { ...start, activities: [...start.activities, blankActivity()] }
  assert.ok(!isDraftDirty(extra, start), 'an empty added activity is not unsaved work')
  assert.ok(!isDraftDirty({ ...start, preparedBy: ' PCpl Sample ' }, start))
})

test('typed activity content or a changed date or sign-off is unsaved work', () => {
  const start = blankReport('PCpl Sample')
  const typed = (patch) => ({ ...start, activities: [{ ...blankActivity(), ...patch }] })
  assert.ok(isDraftDirty(typed({ venue: 'Hall' }), start))
  assert.ok(isDraftDirty(typed({ personnel: ['Pat One'] }), start))
  assert.ok(!isDraftEmpty(typed({ type: 'Seminar' })))
  assert.ok(isDraftDirty({ ...start, date: '2020-01-01' }, start))
  assert.ok(isDraftDirty({ ...start, notedBy: 'Someone' }, start))
})

test('a name typed but not added is unsaved work, yet not report content', () => {
  const start = blankReport('PCpl Sample')
  const withPending = { ...start, activities: [{ ...blankActivity(), personnelInput: 'Pat Tw' }] }
  assert.ok(hasPendingInput(withPending))
  assert.ok(isDraftDirty(withPending, start))
  assert.ok(isDraftEmpty(withPending), 'pending text is not in the report, so the preview stays a placeholder')
})

test('whitespace-only pending text and cleared text are not unsaved work', () => {
  const start = blankReport('PCpl Sample')
  const pending = (text) => ({ ...start, activities: [{ ...blankActivity(), personnelInput: text }] })
  assert.ok(!isDraftDirty(pending('   '), start))
  assert.ok(!hasPendingInput(pending('')))
  assert.ok(isDraftDirty(pending('Pat'), start))
  assert.ok(!isDraftDirty(pending(''), start), 'clearing the text returns the draft to clean')
})

test('pending text is tracked per activity and follows its activity when one is removed', () => {
  const start = blankReport('PCpl Sample')
  const acts = [
    { ...blankActivity(), personnelInput: 'First' },
    blankActivity(),
    { ...blankActivity(), personnelInput: 'Third' },
  ]
  const f = { ...start, activities: acts }
  assert.ok(isDraftDirty(f, start))
  const withoutFirst = { ...f, activities: f.activities.filter((_, i) => i !== 0) }
  assert.ok(isDraftDirty(withoutFirst, start))
  assert.deepEqual(withoutFirst.activities.map((a) => a.personnelInput), ['', 'Third'])
  const onlyBlankLeft = { ...f, activities: [acts[1]] }
  assert.ok(!isDraftDirty(onlyBlankLeft, start))
  const onlyPending = { ...start, activities: [acts[0]] }
  assert.ok(isDraftDirty(onlyPending, start))
  assert.ok(!isDraftDirty({ ...onlyPending, activities: [] }, start), 'removing the only pending activity clears dirtiness')
})

test('a committed chip is content and unsaved work; pending text is only unsaved work', () => {
  const start = blankReport('PCpl Sample')
  const chip = { ...start, activities: [{ ...blankActivity(), personnel: ['Pat One'] }] }
  const pending = { ...start, activities: [{ ...blankActivity(), personnelInput: 'Pat' }] }
  assert.ok(isDraftDirty(chip, start) && !isDraftEmpty(chip))
  assert.ok(isDraftDirty(pending, start) && isDraftEmpty(pending))
})

test('a new or reset form has no pending text and is clean', () => {
  assert.equal(blankActivity().personnelInput, '')
  const start = blankReport('PCpl Sample')
  assert.equal(start.activities[0].personnelInput, '')
  assert.ok(!hasPendingInput(start))
  assert.ok(!isDraftDirty(start, start))
})

test('pending text never reaches the saved report or the group-chat text', () => {
  const withPending = { ...form, activities: [{ ...activity, personnelInput: 'Pat Tw' }] }
  const [saved] = formToReport(withPending).activities
  assert.ok(!('personnelInput' in saved))
  assert.equal(
    reportText(formToReport(withPending), station),
    reportText(formToReport(form), station),
  )
})

test('an activity without the pending field (older state) does not throw', () => {
  const start = blankReport('PCpl Sample')
  const legacy = blankActivity()
  delete legacy.personnelInput
  const f = { ...start, activities: [legacy] }
  assert.ok(!hasPendingInput(f))
  assert.ok(!isDraftDirty(f, start))
})

test('activity headings follow the report line, with Other shown until it is described', () => {
  assert.equal(activityHeading({ ...activity }), 'Clean-up drive – Community')
  assert.equal(activityHeading({ ...blankActivity(), type: 'Other' }), 'Other')
  assert.equal(activityHeading(blankActivity()), '')
})

test('the validation summary counts invalid fields and names the activities', () => {
  const errors = validateReport({ ...form, preparedBy: '', activities: [activity, blankActivity(), blankActivity()] })
  assert.deepEqual(invalidActivities(errors), [1, 2])
  assert.equal(errorSummary(errors), '7 fields need attention · Activities 2 and 3')
  assert.equal(errorSummary(validateReport({ ...form, preparedBy: '' })), '1 field needs attention')
  assert.equal(errorSummary(validateReport({ ...form, activities: [activity, { ...activity, venue: '' }] })),
    '1 field needs attention · Activity 2')
  assert.equal(errorSummary(validateReport(form)), '')
})

test('the submitted report prints exactly the text the draft preview showed', () => {
  // Both views preview reportText(formToReport(form)) and submit formToReport(form); the store only
  // adds id and submittedAt, which the text never uses.
  const preview = reportText(formToReport(form), station)
  const submitted = { ...formToReport(form), id: 'PCR-0099', submittedAt: '2026-11-23T10:00:00Z' }
  assert.equal(reportText(submitted, station), preview)
  const next = blankReport(submitted.preparedBy, submitted.notedBy)
  assert.equal(next.preparedBy, 'PCpl Sample')
  assert.equal(next.activities.length, 1)
})
