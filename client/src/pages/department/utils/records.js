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

// Messages: open a conversation (or close it with null) by changing only `with`, so
// `from=workspace` and any other parameters survive.
export const withConversation = (params, dept) => mergeParams(params, { with: dept })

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

// Who may open what in a department's Documents page. Records come only from the department's own
// lists (or its path), never from the global ones, so another department's id opens nothing.
export const ownDocuments = (documents, dept) => documents.filter((d) => d.department === dept)
export const ownRequests = (requests, dept) => requests.filter((r) => r.department === dept)

// Documents whose path includes this department. They stay open in "For our approval" after the
// department approves, when they are no longer waiting.
export const onPath = (doc, dept) => Boolean(doc.route?.stops.some((s) => s.dept === dept))

export const selectableUpload = (documents, dept, id) => ownDocuments(documents, dept).find((d) => d.id === id)
export const selectableRequest = (requests, dept, id) => ownRequests(requests, dept).find((r) => r.id === id)
export const selectableApproval = (documents, dept, id) => documents.find((d) => d.id === id && onPath(d, dept))

const arrivedAt = (d) => new Date(d.history?.at(-1)?.at ?? d.uploadedAt ?? 0)

// What waits at this department's stop, oldest wait first (the last history entry is when it arrived).
export function waitingQueue(documents, dept) {
  return documents
    .filter((d) => d.status === 'on_route' && d.route?.stops.find((s) => s.state === 'current')?.dept === dept)
    .sort((a, b) => arrivedAt(a) - arrivedAt(b))
}

export const uploadMessage = (doc) => (doc.status === 'on_route' ? 'Document sent along its path.' : 'Document uploaded.')
