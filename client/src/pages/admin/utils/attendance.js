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

// Counts of today's status for people whose `status` is already derived from attendance (the store's
// personnel list). Every status is listed, "not marked" included, so the counts add up to the roster.
export function countByStatus(people) {
  const counts = Object.fromEntries([...ATTENDANCE_STATUSES.map((s) => s.id), NOT_MARKED].map((id) => [id, 0]))
  for (const p of people) counts[p.status in counts ? p.status : NOT_MARKED]++
  return counts
}

// Rows under a status filter: everyone whose current status matches (so records that load or
// change later show up), plus `kept`, the people moved off that status during this roll call,
// who stay in view until the filter changes instead of vanishing mid-click.
export function filteredCrew(crew, attendance, date, filter, kept = []) {
  if (!filter) return crew
  return crew.filter((p) => statusOn(attendance, date, p.id) === filter || kept.includes(p.id))
}

// `kept` after a change while filtered: someone leaving the filtered status stays listed.
export function keepOnChange(kept, attendance, date, filter, personnelIds) {
  if (!filter) return kept
  const leaving = personnelIds.filter((id) => statusOn(attendance, date, id) === filter && !kept.includes(id))
  return leaving.length ? [...kept, ...leaving] : kept
}
