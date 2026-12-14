import { addDays, MIN_DAYS } from '../../../utils/schedule.js'

// Colours for new shifts, picked in turn. Same set the seeded batches use.
export const SHIFT_COLORS = ['#1d4ed8', '#d97706', '#4338ca', '#0f766e', '#be123c', '#7c3aed']

export function nextShift(shifts, colors) {
  const used = new Set(shifts.map((s) => s.color))
  return {
    id: `shift-${Date.now()}`,
    name: '',
    start: 8,
    end: 17,
    color: colors.find((c) => !used.has(c)) ?? colors[shifts.length % colors.length],
  }
}

// A new schedule starts the day after the last one ends (or today), for 15 days.
export function suggestRange(schedules, today) {
  const last = schedules.at(-1)
  const start = last && last.end >= today ? addDays(last.end, 1) : today
  return [start, addDays(start, MIN_DAYS - 1)]
}
