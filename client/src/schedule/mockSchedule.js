// Placeholder duty schedules until the backend is ready: this half of the month, built from
// the mock personnel. Everyone keeps their usual batch and gets one day off a week.
import { PERSONNEL, SHIFTS } from '../pages/admin/data/mockAdmin.js'
import { dayKey } from '../pages/admin/utils/attendance.js'
import { addDays, daysBetween } from '../utils/schedule.js'

export { PERSONNEL }

function currentHalf(today) {
  const [y, m, d] = today.split('-').map(Number)
  const first = d <= 15 ? 1 : 16
  const last = d <= 15 ? 15 : new Date(Date.UTC(y, m, 0)).getUTCDate()
  const key = (day) => `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return [key(first), key(last)]
}

export function seedSchedules(today = dayKey()) {
  const [start, end] = currentHalf(today)
  const days = Object.fromEntries(
    daysBetween(start, end).map((date, n) => {
      const day = Object.fromEntries(SHIFTS.map((s) => [s.id, []]))
      PERSONNEL.forEach((p, i) => {
        if ((i + n) % 7 !== 0) day[p.shiftId].push(p.id)
      })
      return [date, day]
    }),
  )
  const label = (k) => new Date(`${k}T00:00:00Z`).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', timeZone: 'UTC' })
  return [
    {
      id: 'SCH-001',
      title: `Duty schedule ${label(start)}–${end.slice(8).replace(/^0/, '')}`,
      start,
      end,
      shifts: SHIFTS,
      days,
      updatedBy: 'PMSg Ops Staff',
      updatedAt: `${addDays(start, -2)}T09:00:00+08:00`,
    },
  ]
}
