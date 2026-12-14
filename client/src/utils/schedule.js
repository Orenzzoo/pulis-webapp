// Duty schedules: Operations makes one per date range (15 days up to a month). Each schedule
// has its own shifts (batches) and, for every day, who is on each shift.
// Shape: { id, title, start, end, shifts: [{ id, name, start, end, color }],
//          days: { 'YYYY-MM-DD': { [shiftId]: [personnelId, …] } }, updatedBy, updatedAt }
// Dates are station-day keys ('YYYY-MM-DD'), compared as strings.

export const MIN_DAYS = 15
export const MAX_DAYS = 31

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export function daysBetween(start, end) {
  const out = []
  for (let d = start; d <= end && out.length <= 366; d = addDays(d, 1)) out.push(d)
  return out
}

const covers = (s, date) => s.start <= date && date <= s.end

export function scheduleOn(schedules, date) {
  return schedules.find((s) => covers(s, date))
}

export function shiftsOn(schedules, date) {
  return scheduleOn(schedules, date)?.shifts ?? []
}

// { personnelId: shiftId } for one day.
export function assignmentsOn(schedules, date) {
  const day = scheduleOn(schedules, date)?.days[date] ?? {}
  return Object.fromEntries(Object.entries(day).flatMap(([shiftId, ids]) => ids.map((id) => [id, shiftId])))
}

export function crewOn(schedule, date, shiftId) {
  return schedule?.days[date]?.[shiftId] ?? []
}

// Why a range can't be saved, or '' when it can. Ranges may not overlap another schedule,
// so every day has exactly one schedule.
export function rangeProblem(start, end, schedules, ignoreId) {
  if (!start || !end) return 'Pick the first and last day.'
  if (end < start) return 'The last day is before the first day.'
  const days = daysBetween(start, end).length
  if (days < MIN_DAYS) return `A schedule covers at least ${MIN_DAYS} days (this is ${days}).`
  if (days > MAX_DAYS) return `A schedule covers at most one month, ${MAX_DAYS} days (this is ${days}).`
  const clash = schedules.find((s) => s.id !== ignoreId && s.start <= end && start <= s.end)
  if (clash) return `Overlaps "${clash.title}" (${fmtRange(clash.start, clash.end)}).`
  return ''
}

// Put these people on one shift for one day. Someone can only be on one shift a day, so they
// leave any other shift that day.
export function setCell(days, date, shiftId, ids) {
  const day = Object.fromEntries(
    Object.entries(days[date] ?? {}).map(([id, crew]) => [id, crew.filter((p) => !ids.includes(p))]),
  )
  return { ...days, [date]: { ...day, [shiftId]: ids } }
}

// Copy one shift's crew from `date` to every other day of the range.
export function copyCellToAll(days, dates, date, shiftId) {
  const ids = days[date]?.[shiftId] ?? []
  return dates.reduce((acc, d) => setCell(acc, d, shiftId, ids), days)
}

// A new range starts from the last day of the schedule before it, repeated, so Operations
// only changes what's different.
export function startingDays(dates, lastDay = {}) {
  return Object.fromEntries(dates.map((d) => [d, structuredClone(lastDay)]))
}

// Keep the days that are still in range when the dates change; new days copy the nearest one.
export function fitDays(days, dates) {
  const known = Object.keys(days).sort()
  return Object.fromEntries(
    dates.map((d) => {
      if (days[d]) return [d, days[d]]
      const near = known.filter((k) => k <= d).at(-1) ?? known[0]
      return [d, near ? structuredClone(days[near]) : {}]
    }),
  )
}

const DAY = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const YEAR = new Intl.DateTimeFormat('en-PH', { year: 'numeric', timeZone: 'UTC' })
const asDate = (key) => new Date(`${key}T00:00:00Z`)

export function fmtDay(key) {
  return DAY.format(asDate(key))
}

export function fmtRange(start, end) {
  return `${fmtDay(start)} – ${fmtDay(end)}, ${YEAR.format(asDate(end))}`
}

export function weekday(key) {
  return asDate(key).toLocaleDateString('en-PH', { weekday: 'short', timeZone: 'UTC' })
}

// Current, upcoming and past, for the list of schedules.
export function scheduleState(s, today) {
  if (covers(s, today)) return 'current'
  return s.start > today ? 'upcoming' : 'past'
}

// Everyone on a shift on at least one day of the schedule: the batch's members.
export function batchMembers(days, shiftId) {
  return [...new Set(Object.values(days).flatMap((day) => day[shiftId] ?? []))]
}

// Change a batch's members for the whole schedule. People added join it every day (leaving any
// other shift); people removed leave it every day; people kept keep their own days off.
export function setBatch(days, dates, shiftId, ids) {
  const before = new Set(batchMembers(days, shiftId))
  const added = ids.filter((id) => !before.has(id))
  return dates.reduce((acc, d) => {
    const kept = (acc[d]?.[shiftId] ?? []).filter((id) => ids.includes(id))
    return setCell(acc, d, shiftId, [...kept, ...added.filter((id) => !kept.includes(id))])
  }, days)
}
