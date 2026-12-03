import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  fmtDuration,
  formToReport,
  loginMessage,
  logoutMessage,
  matchesInterventionSearch,
  validateForm,
} from '../src/pages/operations/utils/interventions.js'

// The messages print local time; CI runs in UTC, the station does not.
process.env.TZ = 'Asia/Manila'

// Newer ICU puts a narrow no-break space before AM/PM.
const plain = (text) => text.replace(/\s(?=[AP]M)/g, ' ')

const station = { unit: 'TEST STATION', hashtags: ['#Test'] }

const item = {
  id: 'INT-1',
  commander: 'PLt Sample',
  sector: '2',
  subSector: 'A',
  activity: 'Beat patrol',
  location: 'Sample Street',
  startAt: '2026-11-23T05:10:00.000Z', // 1:10 PM in Manila
  endAt: '2026-11-23T07:25:00.000Z',
  teamLeader: 'PSSg Leader',
  dutyGroup: 'Group 1',
  patrollers: ['Pat One', 'Pat Two'],
  mobile: 'Mobile 7',
  information: '',
}

test('durations read as hours and minutes', () => {
  const from = '2026-11-23T00:00:00.000Z'
  assert.equal(fmtDuration(from, '2026-11-23T00:35:00.000Z'), '35 min')
  assert.equal(fmtDuration(from, '2026-11-23T02:00:00.000Z'), '2 hr')
  assert.equal(fmtDuration(from, '2026-11-23T02:15:00.000Z'), '2 hr 15 min')
  assert.equal(fmtDuration(from, '2026-11-22T23:00:00.000Z'), '0 min', 'never negative')
})

test('the log-in post has the header, default paragraph, team and hashtags', () => {
  const text = plain(loginMessage(item, station))
  assert.ok(text.startsWith('PLT SAMPLE\nTEST STATION\n\nSECTOR 2A\n'))
  assert.match(text, /at about 01:10 PM of November 23, 2026/)
  assert.match(text, /Group 1\nPat One\nPat Two\n\nOnboard\nMobile 7/)
  assert.ok(text.endsWith('For info and reference.\n\n#Test'))
})

test('edited information replaces the default paragraph', () => {
  const text = loginMessage({ ...item, information: 'Custom text.' }, station)
  assert.ok(text.includes('Custom text.'))
  assert.ok(!text.includes('Please be informed'))
})

test('the log-out post gives the end time, duration and remarks', () => {
  const text = plain(logoutMessage({ ...item, remarks: 'Quiet shift' }, station))
  assert.match(text, /at about 03:25 PM of November 23, 2026/)
  assert.match(text, /concluded the activity \(2 hr 15 min\)/)
  assert.ok(text.includes('Remarks: Quiet shift'))
})

const form = {
  date: '2026-11-23',
  time: '13:10',
  sector: '2',
  subSector: ' a ',
  activity: 'Other',
  otherActivity: ' Checkpoint ',
  location: ' Sample Street ',
  commander: 'PLt Sample',
  teamLeader: 'PSSg Leader',
  dutyGroup: '',
  patrollers: ['Pat One'],
  mobile: '',
  information: '',
}

test('the form is trimmed and converted before saving', () => {
  const report = formToReport(form)
  assert.equal(report.startAt, '2026-11-23T05:10:00.000Z')
  assert.equal(report.subSector, 'A')
  assert.equal(report.activity, 'Checkpoint')
  assert.equal(report.location, 'Sample Street')
})

test('a complete form has no errors', () => {
  assert.deepEqual(Object.values(validateForm(form)).filter(Boolean), [])
})

test('missing fields are reported', () => {
  const errors = validateForm({ ...form, location: '  ', patrollers: [], otherActivity: '' })
  assert.equal(errors.location, 'Required')
  assert.equal(errors.patrollers, 'Add at least one patroller')
  assert.equal(errors.activity, 'Describe the activity')
})

test('search looks at patrollers and ignores case', () => {
  assert.ok(matchesInterventionSearch(item, 'pat two'))
  assert.ok(matchesInterventionSearch(item, '  '))
  assert.ok(!matchesInterventionSearch(item, 'nobody'))
})
