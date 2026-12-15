// The Home page's "Needs attention" list: open requests and personnel issues in one list,
// most urgent first. Order: overdue requests, AWOL issues, requests due today (or urgent),
// other issues, then the remaining requests by due date.
import { dayKey } from './attendance.js'

const isOpenRequest = (r) => r.status === 'pending' || r.status === 'in_progress'

// Same station (Manila) date, whatever the browser's time zone.
function sameDay(a, b) {
  return dayKey(new Date(a)) === dayKey(new Date(b))
}

export function requestRank(request, now = new Date()) {
  if (isOpenRequest(request) && new Date(request.due) < now) return 0
  if (sameDay(request.due, now) || request.urgent) return 2
  return 4
}

export function issueRank(issue) {
  return issue.type === 'AWOL' ? 1 : 3
}

// Rows: { kind: 'request' | 'issue', item, rank }. Ties keep requests in due order.
export function needsAttention(requests, issues, now = new Date()) {
  const rows = [
    ...requests.filter(isOpenRequest).map((item) => ({ kind: 'request', item, rank: requestRank(item, now) })),
    ...issues.map((item) => ({ kind: 'issue', item, rank: issueRank(item) })),
  ]
  return rows.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank
    if (a.kind === 'request' && b.kind === 'request') return new Date(a.item.due) - new Date(b.item.due)
    return 0
  })
}

// Shifts running at hour `h` (0–24); overnight shifts wrap past midnight.
export function onShiftAt(shifts, h) {
  return shifts.filter((s) => (s.start < s.end ? h >= s.start && h < s.end : h >= s.start || h < s.end))
}
