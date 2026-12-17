// Daily attendance (roll call). One entry per person per station date, like the planned
// daily_status table: { status, note, markedBy, markedAt }. No entry means "not marked".

export const ATTENDANCE_STATUSES = [
  { id: 'on-duty', label: 'On duty' },
  { id: 'absent', label: 'Absent' },
  { id: 'awol', label: 'AWOL' },
  { id: 'on-leave', label: 'On leave' },
  { id: 'off-duty', label: 'Off duty' },
]

export const NOT_MARKED = 'not-marked'

export const STATUS_LABEL = {
  ...Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s.id, s.label])),
  [NOT_MARKED]: 'Not marked',
}

// The station's calendar date as 'YYYY-MM-DD'. Not toISOString(): that's UTC, which is still
// yesterday until 8 AM in Manila. ('en-CA' formats dates as YYYY-MM-DD.)
const MANILA = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' })

export function dayKey(date = new Date()) {
  return MANILA.format(date)
}

// Day arithmetic on the key itself, in UTC, so local daylight-saving or timezone can't skew it.
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export function isValidKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false
  return addDays(key, 0) === key // rejects 2026-02-30 and the like
}

// "Monday, Dec 7, 2026" for a key, without timezone drift.
export function fmtDayKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-PH', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function statusOn(attendance, date, personnelId) {
  return attendance[date]?.[personnelId]?.status ?? NOT_MARKED
}

// Counts for every status plus "not marked", for the given people on that date.
export function countStatuses(attendance, date, people) {
  const counts = Object.fromEntries([...ATTENDANCE_STATUSES.map((s) => s.id), NOT_MARKED].map((id) => [id, 0]))
  for (const p of people) counts[statusOn(attendance, date, p.id)]++
  return counts
}

// Today's roll-call summary for Admin Home: only officers assigned to a shift today can be
// marked, so unscheduled / off-duty officers (shiftId == null) do not inflate `notMarked`.
export function summarizeTodayAttendance(personnel) {
  const counts = { total: personnel.length, onDuty: 0, absent: 0, awol: 0, notMarked: 0 }
  for (const p of personnel) {
    if (p.status === 'on-duty') counts.onDuty += 1
    else if (p.status === 'absent') counts.absent += 1
    else if (p.status === 'awol') counts.awol += 1
    else if (p.status === NOT_MARKED && p.shiftId != null) counts.notMarked += 1
  }
  return counts
}
