// Station clock for the Admin Home. The station runs on Asia/Manila time, so every date, greeting,
// "now" marker and duty-date on the dashboard is read in Manila, whatever time zone the browser is in.
import { assignmentsOn, scheduleOn, shiftsOn } from '../../../utils/schedule.js'
import { addDays, dayKey, statusOn } from './attendance.js'

export const STATION_TZ = 'Asia/Manila'

const PARTS = new Intl.DateTimeFormat('en-US', { timeZone: STATION_TZ, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
const LONG_DATE = new Intl.DateTimeFormat('en-PH', { timeZone: STATION_TZ, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
const CLOCK = new Intl.DateTimeFormat('en-PH', { timeZone: STATION_TZ, hour: 'numeric', minute: '2-digit' })
const SHORT_DATE = new Intl.DateTimeFormat('en-PH', { timeZone: STATION_TZ, month: 'short', day: 'numeric' })

// Hours since Manila midnight, e.g. 22.5 for 10:30 PM.
export function stationHour(date) {
  const parts = Object.fromEntries(PARTS.formatToParts(date).map((p) => [p.type, p.value]))
  return Number(parts.hour) % 24 + Number(parts.minute) / 60
}

export function greeting(date) {
  const hour = stationHour(date)
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export const fmtStationDate = (date) => LONG_DATE.format(date)
export const fmtStationTime = (date) => CLOCK.format(date)

// Days between two station dates ('YYYY-MM-DD'), counted on the keys so time zones can't skew it.
function keyDiff(a, b) {
  const toUtc = (key) => Date.UTC(...key.split('-').map((n, i) => Number(n) - (i === 1 ? 1 : 0)))
  return Math.round((toUtc(a) - toUtc(b)) / 86_400_000)
}

// "Today, 3:00 PM" / "Tomorrow" / "Yesterday" / "Dec 17", by the station calendar.
export function fmtDueAt(iso, now) {
  const due = new Date(iso)
  const diff = keyDiff(dayKey(due), dayKey(now))
  if (diff === 0) return 'Today, ' + CLOCK.format(due)
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return SHORT_DATE.format(due)
}

// "10 min ago" / "3 hrs ago" / "Yesterday" / "Dec 12", by the station calendar.
export function fmtAgoAt(iso, now) {
  const then = new Date(iso)
  const mins = Math.round((now - then) / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const diff = keyDiff(dayKey(then), dayKey(now))
  if (diff === 0) return `${Math.round(mins / 60)} hr${mins < 90 ? '' : 's'} ago`
  if (diff === -1) return 'Yesterday'
  return SHORT_DATE.format(then)
}

// Monday of the station week that holds `key`.
export function weekStartOf(key) {
  const [y, m, d] = key.split('-').map(Number)
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sunday
  return addDays(key, -((weekday + 6) % 7))
}

const overnight = (shift) => shift.start >= shift.end

// The shifts running now, each with its duty date: the station date its roster and roll call
// belong to. After midnight an overnight shift is still yesterday's, and tonight's copy of the
// same shift has not started yet.
export function activeShifts(schedules, now) {
  const today = dayKey(now)
  const yesterday = addDays(today, -1)
  const hour = stationHour(now)
  const running = []
  for (const shift of shiftsOn(schedules, yesterday)) {
    if (overnight(shift) && hour < shift.end) running.push({ shift, date: yesterday })
  }
  for (const shift of shiftsOn(schedules, today)) {
    const on = overnight(shift) ? hour >= shift.start : hour >= shift.start && hour < shift.end
    if (on) running.push({ shift, date: today })
  }
  return running
}

// Personnel marked "on duty" for a shift that is running now. A person counts once even when
// two running shifts list them (last night's crew still on at 5 AM, and an early shift).
export function onDutyNow(schedules, attendance, now) {
  const ids = new Set()
  for (const { shift, date } of activeShifts(schedules, now)) {
    for (const [personId, shiftId] of Object.entries(assignmentsOn(schedules, date))) {
      if (shiftId === shift.id && statusOn(attendance, date, personId) === 'on-duty') ids.add(personId)
    }
  }
  return ids.size
}

function crewIds(schedules, date, shiftId) {
  return Object.entries(assignmentsOn(schedules, date)).filter(([, id]) => id === shiftId).map(([personId]) => personId)
}

// One row per batch for today's timeline, each tied to the duty it shows right now. Until last
// night's overnight batch ends, its row is last night's duty in full: the shift hours, roster,
// roll call and links all come from yesterday's schedule, even when today's schedule reuses the
// batch id with other hours or other people. Once it ends, the row becomes today's batch.
export function dutyRows(schedules, now) {
  const today = dayKey(now)
  const yesterday = addDays(today, -1)
  const stillOn = activeShifts(schedules, now).filter((entry) => entry.date === yesterday)
  const rows = shiftsOn(schedules, today).map((shift) =>
    stillOn.find((entry) => entry.shift.id === shift.id) ?? { shift, date: today })
  // Last night's batch is still on duty even if today's schedule no longer lists it.
  for (const entry of stillOn) {
    if (!rows.includes(entry)) rows.push(entry)
  }
  return rows.map((row) => ({ ...row, crew: crewIds(schedules, row.date, row.shift.id) }))
}

// "View shift" for a duty row. The schedule page opens the period that covers today unless it is
// given one, so last night's batch from an earlier period must name that period (id) or the page
// would show the new period's batch and drop the date.
export function scheduleShiftPath(schedules, date, shiftId) {
  const id = scheduleOn(schedules, date)?.id
  const query = new URLSearchParams({ ...(id && { id }), day: date, date, shift: shiftId })
  return '/admin/schedule?' + query
}

// How a request's due date reads on the dashboards: overdue, due today (or urgent), or later.
// The day is the Manila day, so a 9 AM deadline is "today" in every browser.
export function dueLabel(request, now) {
  const text = fmtDueAt(request.due, now)
  if (new Date(request.due) < now) return { tone: 'danger', text: 'Overdue · ' + text }
  if (dayKey(new Date(request.due)) === dayKey(now) || request.urgent) return { tone: 'warn', text }
  return { tone: 'muted', text }
}

// "Mon, Dec 14" for a station date key.
export function fmtDutyDate(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-PH', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' })
}
