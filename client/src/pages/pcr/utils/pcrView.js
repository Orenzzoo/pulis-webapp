import { withoutWorkspace, workspaceSearch } from '../../../utils/workspaceNavigation.js'
import { RANGES } from './reports.js'

const RANGE_IDS = RANGES.map((r) => r.id)

// The Submitted reports list in the URL: ?range=week|month (All when absent, as the page always
// opened), ?id=<report>.
export const pickRange = (param) => (RANGE_IDS.includes(param) ? param : 'all')

// The page's own parameters. Everything else in the address is someone else's and is kept as it
// is, repeated parameters included.
const PAGE_PARAMS = ['range', 'id']

export function reportsSearch(params, { range, id } = {}) {
  const next = new URLSearchParams(params)
  for (const key of PAGE_PARAMS) next.delete(key)
  if (range && range !== 'all') next.set('range', range)
  if (id) next.set('id', id)
  const text = next.toString()
  return text ? `?${text}` : ''
}

const pagePath = (pathname) => pathname.replace(/\/+$/, '').toLowerCase() || '/'

// Where a legacy PCR link goes instead, or null. PCR has one interface now:
// - `?layout=workspace` on any PCR page opens the same Concept B page without it;
// - a report opened on the Daily report page (`/pcr?id=PCR-0026`, from Recent reports) opens it in
//   Submitted reports, which has the report inspector.
// Every other parameter (repeated ones too) and the hash are kept; the layout redirect replaces
// the history entry, so Back skips it.
export function pcrLegacyRedirect({ pathname, search, hash = '' }) {
  const params = new URLSearchParams(search)
  if (pagePath(pathname) === '/pcr' && params.get('id')) {
    const rest = workspaceSearch(params, false).toString()
    return { pathname: '/pcr/reports', search: rest ? `?${rest}` : '', hash }
  }
  return withoutWorkspace({ pathname, search, hash })
}

// DOM id of a control inside one activity of the form (the key stays put when activities are removed).
export const activityControlId = (formId, key, field) => `${formId}-a${key}-${field}`

// The newest report already submitted for `date`, if any: the form warns, it doesn't block.
export function reportOnDate(reports, date) {
  if (!date) return null
  return reports
    .filter((r) => r.date === date)
    .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))[0] ?? null
}
