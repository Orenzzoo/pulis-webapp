// Filters for the Admin Home's prioritized requests. Each open request lands in at most one of
// overdue / due today, so the header's "1 overdue · 2 due today" never counts a request twice.
// "This week" is what is still to come this station week (Monday to Sunday, Manila time).
import { needsAttention } from './attention.js'
import { addDays, dayKey } from './attendance.js'
import { weekStartOf } from './stationTime.js'

export const REQUEST_FILTERS = [
  ['all', 'All open'],
  ['overdue', 'Overdue'],
  ['today', 'Due today'],
  ['week', 'This week'],
]

// How many rows the panel shows before "Show more".
export const PAGE_SIZE = 6

export function requestRows(requests, now) {
  const today = dayKey(now)
  const weekStart = weekStartOf(today)
  const weekEnd = addDays(weekStart, 7)
  return needsAttention(requests, [], now).map(({ item: request }) => {
    const due = dayKey(new Date(request.due))
    const overdue = new Date(request.due) < now
    return {
      request,
      overdue,
      today: !overdue && due === today,
      week: !overdue && due >= weekStart && due < weekEnd,
    }
  })
}

export function filterCounts(rows) {
  return Object.fromEntries(REQUEST_FILTERS.map(([id]) => [id, filterRows(rows, id).length]))
}

export function filterRows(rows, filter) {
  return filter === 'all' ? rows : rows.filter((row) => row[filter])
}

// "Show more" reveals the next page and moves focus to the first request it revealed, so a
// keyboard user is not dropped on <body> when the last "Show more" button disappears.
export function nextPage(shownCount, total) {
  return { limit: shownCount + PAGE_SIZE, focusIndex: shownCount, revealed: Math.min(PAGE_SIZE, total - shownCount) }
}
