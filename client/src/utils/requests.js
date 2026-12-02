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
  return [request.id, request.title, request.department, request.requester]
    .some((field) => field.toLowerCase().includes(q))
}
