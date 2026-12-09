export const REQUEST_STATUS = {
  pending: 'Pending',
  in_progress: 'In progress',
  released: 'Released',
  declined: 'Declined',
}

export const REQUEST_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'released', label: 'Released' },
  { id: 'declined', label: 'Declined' },
]

export function isOpen(request) {
  return request.status === 'pending' || request.status === 'in_progress'
}

export function matchesSearch(request, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [request.id, request.title, request.department, request.to, request.requester]
    .some((field) => (field ?? '').toLowerCase().includes(q))
}

// Requests the department was asked for, and the ones it sent.
export const askedOf = (requests, dept) => requests.filter((r) => r.to === dept)
export const sentBy = (requests, dept) => requests.filter((r) => r.department === dept && r.to !== dept)

// Open first (soonest needed), then closed ones (most recent first).
export function byUrgency(a, b) {
  if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1
  return isOpen(a) ? new Date(a.due) - new Date(b.due) : new Date(b.createdAt) - new Date(a.createdAt)
}
