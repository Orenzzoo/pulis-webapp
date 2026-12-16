import { isOngoing } from './interventions.js'
import { RANGES } from './reports.js'
import { withoutWorkspace, workspaceSearch } from '../../../utils/workspaceNavigation.js'

const RANGE_IDS = RANGES.map((r) => r.id)

// The list the Interventions page shows: the one in the URL, else Out now. A link straight to a
// team that is already back (search, the Chief's overview) opens All, so its row is in the list.
export function pickRange(param, selected) {
  if (RANGE_IDS.includes(param)) return param
  return selected && !isOngoing(selected) ? 'all' : 'out'
}

// The page's own parameters. Everything else in the address is someone else's and is kept as it
// is, repeated parameters included.
const PAGE_PARAMS = ['range', 'id', 'new']

// The address for a list (`range`, Out now when 'out' or absent), a team (`id`) or the form
// (`compose`).
export function interventionsSearch(params, { range, id, compose } = {}) {
  const next = new URLSearchParams(params)
  for (const key of PAGE_PARAMS) next.delete(key)
  if (range && range !== 'out') next.set('range', range)
  if (id) next.set('id', id)
  if (compose) next.set('new', '1')
  const text = next.toString()
  return text ? `?${text}` : ''
}

// The old Submitted reports page (/operations/reports) is part of Interventions now. Its links
// keep working, legacy Workspace ones too: they open All, with the same report and every other
// parameter and the hash kept, and no `layout`.
export function reportsRedirect({ pathname, search, hash = '' }) {
  if (pathname.replace(/\/+$/, '').toLowerCase() !== '/operations/reports') return null
  const params = workspaceSearch(new URLSearchParams(search), false)
  params.set('range', 'all')
  return { pathname: '/operations', search: `?${params}`, hash }
}

// Where a legacy Operations link goes instead, or null: Submitted reports opens Interventions, and a
// `?layout=workspace` link opens the same Concept B page. Operations has no Workspace any more.
export function opsLegacyRedirect(location) {
  return reportsRedirect(location) ?? withoutWorkspace(location)
}
