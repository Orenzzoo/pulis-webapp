// What the Concept B Requests and Documents modules list, for every role. Pure, so the lists,
// counts and sort orders can be pinned by tests. The rules are the ones the Classic pages used:
// askedOf / sentBy for requests, receivedBy for documents other departments sent, waitingFor for
// "For our approval".

import { receivedBy } from './activity.js'
import { DOC_TABS, inDocTab, matchesDocSearch } from './documents.js'
import { isIssued } from './issuances.js'
import { askedOf, byUrgency, isOpen, matchesSearch, sentBy } from './requests.js'
import { waitingFor } from './routes.js'

export const ADMIN = 'Admin Dept'
export const MINE = '__mine'
export const OTHERS = '__others'

// ---------- Requests ----------

// The Chief sees every request in one read-only list; everyone else has two boxes.
export function requestBoxes(requests, mine, stationWide = false) {
  if (stationWide) return { all: requests }
  return { asked: askedOf(requests, mine), sent: sentBy(requests, mine) }
}

// Which box a link opens: the one the requested id is in, else `box=sent`, else "asked".
export function requestBox(boxes, id, box) {
  if (boxes.all) return 'all'
  if (id && boxes.sent.some((r) => r.id === id)) return 'sent'
  if (id && boxes.asked.some((r) => r.id === id)) return 'asked'
  return box === 'sent' ? 'sent' : 'asked'
}

// Status counts over what the search matches, and the rows shown for the status filter.
// Open first (soonest due), then closed (newest first).
export function filterRequests(list, { status = 'all', query = '' } = {}) {
  const counts = { all: 0 }
  const shown = []
  for (const r of list) {
    if (!matchesSearch(r, query)) continue
    counts.all += 1
    counts[r.status] = (counts[r.status] ?? 0) + 1
    if (status === 'all' || r.status === status) shown.push(r)
  }
  shown.sort(byUrgency)
  return { counts, shown }
}

export const openCount = (list) => list.filter(isOpen).length

// ---------- Documents ----------

// Sections each role's Documents page has, in tab order.
export const DOCUMENT_SECTIONS = {
  admin: ['documents', 'approvals', 'forms'],
  department: ['uploads', 'received', 'approvals'],
  chief: ['documents', 'issued', 'approvals'],
}

export function documentSection(kind, view) {
  const sections = DOCUMENT_SECTIONS[kind]
  return sections.includes(view) ? view : sections[0]
}

// The documents in each section for `mine`.
export function documentLists(kind, { documents, requests, mine }) {
  const approvals = waitingFor(documents, mine)
  if (kind === 'admin') return { documents, approvals }
  if (kind === 'chief') return { documents, issued: documents.filter((d) => d.department === mine && isIssued(d)), approvals }
  return {
    uploads: documents.filter((d) => d.department === mine),
    received: receivedBy(documents, requests, mine),
    approvals,
  }
}

// Status counts and rows for a document list, newest change first. `scope` (Admin's "All
// documents") is '' for every department, MINE, OTHERS or one department's name.
export function filterDocuments(list, { status = 'all', scope = '', query = '', mine = '' } = {}) {
  const counts = { all: 0 }
  const shown = []
  for (const d of list) {
    const inScope = !scope || (scope === MINE ? d.department === mine : scope === OTHERS ? d.department !== mine : d.department === scope)
    if (!inScope || !matchesDocSearch(d, query)) continue
    // A tab can gather several statuses ("On a path"), so count per tab, not per status.
    for (const tab of DOC_TABS) if (inDocTab(d, tab.id)) counts[tab.id] = (counts[tab.id] ?? 0) + 1
    if (inDocTab(d, status)) shown.push(d)
  }
  shown.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
  return { counts, shown }
}

// When a document reached this stop: the latest step in its history.
export const arrivedAt = (d) => d.history?.at(-1)?.at ?? d.updatedAt ?? d.createdAt

// What an upload says once it's saved: a routed upload goes along its path; Admin files its own;
// a department's upload starts in Admin's review.
export function uploadFeedback(kind, routed) {
  if (routed) return 'Document sent along its path.'
  return kind === 'admin' ? 'Document filed.' : 'Document uploaded for review.'
}

// "For our approval": oldest wait first.
export function approvalQueue(list) {
  return [...list].sort((a, b) => new Date(arrivedAt(a)) - new Date(arrivedAt(b)))
}

// The document a link opens in a section. In "For our approval" a document stays open after
// this department approves it (it is no longer waiting, but it is still on our path).
export function selectableDocument(section, lists, documents, id, mine) {
  if (!id) return null
  if (section === 'approvals') {
    return documents.find((d) => d.id === id && d.route?.stops.some((s) => s.dept === mine)) ?? null
  }
  if (section === 'forms') return null
  return lists[section]?.find((d) => d.id === id) ?? null
}

// ---------- Links ----------

// The Requests page next to a Documents page: /admin/documents -> /admin/requests,
// /operations/documents -> /operations/requests, /hrau -> /hrau/requests.
export function requestsPathFor(documentsPath) {
  const base = documentsPath.replace(/\/+$/, '').replace(/\/documents$/i, '')
  return `${base}/requests`
}

// Requests used to be sections of Documents. A legacy Documents link that means a request
// returns the Requests page query that shows the same thing, or null.
//   Admin:       ?view=requests[&box=sent][&id][&new=1|ask]
//   Departments: ?view=requests (what we sent), ?view=asked (asked of us), ?new=request
//   Chief:       ?view=requests[&id]
export function legacyRequestsQuery(kind, params) {
  const view = params.get('view')
  const fromDocs = kind === 'department' && params.get('new') === 'request'
  if (view !== 'requests' && view !== 'asked' && !fromDocs) return null
  if (view === 'asked' && kind !== 'department') return null
  const next = new URLSearchParams(params)
  next.delete('view')
  if (kind === 'department') {
    if (view === 'requests' || fromDocs) next.set('box', 'sent')
    if (fromDocs) next.set('new', 'ask')
  }
  if (kind === 'chief') {
    next.delete('box')
    next.delete('new')
  }
  return next.toString()
}

// Where a legacy Documents link goes instead, or null when it is a Documents link after all.
// Everything else in the link survives: other parameters (repeated ones too, in order) and the
// #fragment. The caller replaces the history entry, so Back skips the old address.
export function legacyRequestsTarget(kind, { pathname, search, hash = '' }) {
  const query = legacyRequestsQuery(kind, new URLSearchParams(search))
  if (query === null) return null
  return { pathname: requestsPathFor(pathname), search: query ? `?${query}` : '', hash }
}
