import { workspaceDestination } from '../../../utils/workspaceNavigation.js'
import { inRange, isOngoing, matchesInterventionSearch } from './interventions.js'

// Workspace link to another Operations page. Keeps unrelated params but drops `id`, which selects a
// report/team on the current page, plus the department Documents `view` and `new`, which mean
// nothing on the destination.
export function opsWorkspaceDestination(pathname, params) {
  const next = new URLSearchParams(params)
  next.delete('id')
  next.delete('view')
  next.delete('new')
  return workspaceDestination(pathname, true, next)
}

// Shared by the Classic and workspace Submitted reports pages so both filter and sort the same way.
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

export function countInRange(filtered, rangeId) {
  return filtered.filter((i) => inRange(i, rangeId)).length
}

// Teams still out first, then newest.
export function sortedInRange(filtered, rangeId) {
  return filtered
    .filter((i) => inRange(i, rangeId))
    .sort((a, b) => isOngoing(b) - isOngoing(a) || new Date(b.startAt) - new Date(a.startAt))
}

export function reportsSummary(shown) {
  const out = shown.filter(isOngoing).length
  const text = `${shown.length} report${shown.length === 1 ? '' : 's'}`
  return out ? `${text}, ${out} team${out === 1 ? '' : 's'} still out` : text
}

export function patrollerLabel(i) {
  return [i.dutyGroup, `${i.patrollers.length} patroller${i.patrollers.length === 1 ? '' : 's'}`, i.mobile]
    .filter(Boolean)
    .join(' · ')
}
