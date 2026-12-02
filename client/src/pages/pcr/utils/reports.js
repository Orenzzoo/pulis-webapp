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
  return { time: '', type: '', otherType: '', topic: '', venue: '', participants: '', personnel: [], details: '' }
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
