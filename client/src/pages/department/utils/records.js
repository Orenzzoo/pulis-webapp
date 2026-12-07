import { matchesDocSearch } from '../../../utils/documents.js'
import { isOpen, matchesSearch } from '../../../utils/requests.js'

// Every workspace URL write goes through here so `layout` and unrelated params (repeated ones too)
// survive. `changes` maps a key to a value to set, or to null to delete it.
export function mergeParams(params, changes) {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(changes)) {
    if (value == null) next.delete(key)
    else next.set(key, value)
  }
  return next
}

// Same search, filter and sort rules as the Classic page.
export function visibleDocs(docs, query, status) {
  return docs
    .filter((d) => matchesDocSearch(d, query) && (status === 'all' || d.status === status))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
}

// Open requests first (soonest needed), then closed ones (most recent first).
export function visibleRequests(requests, query, status) {
  return requests
    .filter((r) => matchesSearch(r, query) && (status === 'all' || r.status === status))
    .sort((a, b) => {
      if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
      return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.createdAt) - new Date(a.createdAt)
    })
}

// Status counts follow the search, like Classic.
export function statusCount(records, query, matches, status) {
  const found = records.filter((r) => matches(r, query))
  return status === 'all' ? found.length : found.filter((r) => r.status === status).length
}
