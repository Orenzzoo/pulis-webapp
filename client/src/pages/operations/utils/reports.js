import { inRange, isOngoing, matchesInterventionSearch } from './interventions.js'

// The Interventions page's ranges, filter and sort.
export const RANGES = [
  { id: 'out', label: 'Out now' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'all', label: 'All' },
]

export function filterReports(interventions, { sector, activity, query }) {
  return interventions.filter(
    (i) =>
      (!sector || i.sector === sector) &&
      (!activity || i.activity === activity) &&
      matchesInterventionSearch(i, query),
  )
}

export function countInRange(filtered, rangeId, now = new Date()) {
  return filtered.filter((i) => inRange(i, rangeId, now)).length
}

// Teams still out first, then newest.
export function sortedInRange(filtered, rangeId, now = new Date()) {
  return filtered
    .filter((i) => inRange(i, rangeId, now))
    .sort((a, b) => isOngoing(b) - isOngoing(a) || new Date(b.startAt) - new Date(a.startAt))
}

export function reportsSummary(shown) {
  const out = shown.filter(isOngoing).length
  const text = `${shown.length} report${shown.length === 1 ? '' : 's'}`
  return out ? `${text}, ${out} team${out === 1 ? '' : 's'} still out` : text
}
