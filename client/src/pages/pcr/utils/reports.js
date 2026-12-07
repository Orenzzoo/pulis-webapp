// Helpers for the PCR daily activity report, including the text posted to the group chat.
import { todayInput } from '../../../utils/date.js'

export const longDate = (ymd) =>
  ymd ? new Date(`${ymd}T00:00:00`).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

// "14:00" -> "2:00 PM"
export function fmtTime(hhmm) {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })
}

export function blankActivity() {
  return { time: '', type: '', otherType: '', topic: '', venue: '', participants: '', personnel: [], personnelInput: '', details: '' }
}

export function blankReport(preparedBy, notedBy = '') {
  return { date: todayInput(), activities: [blankActivity()], preparedBy, notedBy }
}

const activityType = (a) => (a.type === 'Other' ? a.otherType.trim() : a.type)

// Form state -> the report as saved and printed.
export function formToReport(f) {
  return {
    date: f.date,
    preparedBy: f.preparedBy.trim(),
    notedBy: f.notedBy.trim(),
    activities: f.activities.map((a) => ({
      time: a.time,
      type: activityType(a),
      topic: a.topic.trim(),
      venue: a.venue.trim(),
      participants: a.participants.trim(),
      personnel: a.personnel,
      details: a.details.trim(),
    })),
  }
}

// Errors keyed like "date" or "activities.0.venue".
export function validateReport(f) {
  const errors = {
    date: !f.date && 'Required',
    preparedBy: !f.preparedBy.trim() && 'Required',
  }
  f.activities.forEach((a, i) => {
    errors[`activities.${i}.type`] = (!a.type && 'Pick a type') || (a.type === 'Other' && !a.otherType.trim() && 'Describe the activity')
    errors[`activities.${i}.topic`] = !a.topic.trim() && 'Required'
    errors[`activities.${i}.venue`] = !a.venue.trim() && 'Required'
  })
  return errors
}

// The text the PCR Dept posts to the group chat at the end of the day.
export function reportText(report, station) {
  const lines = ['PCR DAILY ACTIVITY REPORT', station.unit, longDate(report.date), '']
  report.activities.forEach((a, i) => {
    lines.push(`${i + 1}. ${[a.type, a.topic].filter(Boolean).join(' – ')}`)
    if (a.time) lines.push(`   Time: ${fmtTime(a.time)}`)
    if (a.venue) lines.push(`   Venue: ${a.venue}`)
    if (a.participants) lines.push(`   Participants: ${a.participants}`)
    if (a.personnel.length) lines.push(`   Personnel: ${a.personnel.join(', ')}`)
    if (a.details) lines.push(`   Details: ${a.details}`)
    lines.push('')
  })
  lines.push('Prepared by:', report.preparedBy || '…', 'PCR Dept')
  if (report.notedBy) lines.push('', 'Noted by:', report.notedBy)
  lines.push('', 'For info and reference.', '', ...station.hashtags)
  return lines.join('\n')
}

export function matchesReportSearch(report, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  const fields = [report.id, report.preparedBy, report.notedBy, longDate(report.date)]
  for (const a of report.activities) fields.push(a.type, a.topic, a.venue, a.participants, a.details, ...a.personnel)
  return fields.some((f) => f?.toLowerCase().includes(q))
}

// range: 'week' (Monday to today), 'month' (this calendar month) or 'all'
export function reportInRange(report, range) {
  if (range === 'all') return true
  const d = new Date(`${report.date}T00:00:00`)
  const now = new Date()
  if (range === 'month') return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  return d >= monday
}

// ---------- Submitted reports list (shared by the Classic and workspace pages) ----------

export const RANGES = [
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All' },
]

export const activitiesLabel = (n) => `${n} activit${n === 1 ? 'y' : 'ies'}`

// `type` matches any activity of that type; `query` uses matchesReportSearch.
export function filterReports(reports, { type, query }) {
  return reports.filter((r) => (!type || r.activities.some((a) => a.type === type)) && matchesReportSearch(r, query))
}

export function countInRange(filtered, range) {
  return filtered.filter((r) => reportInRange(r, range)).length
}

// Newest report date first; same date, latest submitted first.
export function sortedInRange(filtered, range) {
  return filtered
    .filter((r) => reportInRange(r, range))
    .sort((a, b) => b.date.localeCompare(a.date) || b.submittedAt.localeCompare(a.submittedAt))
}

// "6 reports, 8 activities", the same wording as the Classic list footer.
export function reportsSummary(shown) {
  const activities = shown.reduce((n, r) => n + r.activities.length, 0)
  return `${shown.length} report${shown.length === 1 ? '' : 's'}, ${activitiesLabel(activities)}`
}

// ---------- Draft state (workspace form, preview placeholder, layout-switch guard) ----------

// True when the user typed or picked anything in this activity.
export function hasActivityContent(a) {
  return [a.time, a.type, a.otherType, a.topic, a.venue, a.participants, a.details].some((v) => v?.trim()) ||
    a.personnel.length > 0
}

// Nothing to preview yet: no activity has content. The date and sign-off are prefilled.
export function isDraftEmpty(f) {
  return !f.activities.some(hasActivityContent)
}

// A personnel name typed but not added yet (form-only `personnelInput`). It isn't in the report,
// so it stays out of hasActivityContent/isDraftEmpty, but a layout switch would still lose it.
export function hasPendingInput(f) {
  return f.activities.some((a) => a.personnelInput?.trim())
}

// Unsaved work worth a confirmation before a layout switch discards it: an activity with content,
// a pending personnel name, or a date or sign-off changed from what the form started with.
// Empty added activities don't count.
export function isDraftDirty(f, start) {
  return !isDraftEmpty(f) || hasPendingInput(f) || f.date !== start.date ||
    f.preparedBy.trim() !== start.preparedBy.trim() || f.notedBy.trim() !== start.notedBy.trim()
}

// Heading for an activity in the form ("Seminar – Topic"), like the numbered line in reportText.
export function activityHeading(a) {
  const type = a.type === 'Other' ? a.otherType.trim() || 'Other' : a.type
  return [type, a.topic.trim()].filter(Boolean).join(' – ')
}

// Index of every activity with an error, from validateReport's keys.
export function invalidActivities(errors) {
  const found = new Set()
  for (const [key, value] of Object.entries(errors)) {
    const match = value && /^activities\.(\d+)\./.exec(key)
    if (match) found.add(Number(match[1]))
  }
  return [...found].sort((a, b) => a - b)
}

// "3 fields need attention · Activities 1 and 2". Empty when the form is valid.
export function errorSummary(errors) {
  const fields = Object.values(errors).filter(Boolean).length
  if (!fields) return ''
  const text = `${fields} field${fields === 1 ? ' needs' : 's need'} attention`
  const numbers = invalidActivities(errors).map((i) => i + 1)
  if (!numbers.length) return text
  const list = numbers.length === 1 ? `Activity ${numbers[0]}`
    : `Activities ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`
  return `${text} · ${list}`
}
