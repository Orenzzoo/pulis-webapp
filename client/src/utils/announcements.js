// Announcements from the Chief of Police to every department or to chosen ones.
// `audience` is 'all' or a list of department names.

export const PRIORITY = { normal: 'Normal', urgent: 'Urgent' }

export function isFor(announcement, dept) {
  return announcement.audience === 'all' || announcement.audience.includes(dept)
}

// Newest first, only the ones addressed to this department.
export function forDept(announcements, dept) {
  return announcements
    .filter((a) => isFor(a, dept))
    .sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt))
}

export function unreadFor(announcements, dept) {
  return forDept(announcements, dept).filter((a) => !a.readBy[dept])
}

// Who it went to, in the station's department order.
export function recipients(announcement, departments) {
  return announcement.audience === 'all' ? departments : departments.filter((d) => announcement.audience.includes(d))
}

// { read: [...], unread: [...] } department names, for the Chief's read receipts.
export function readStatus(announcement, departments) {
  const to = recipients(announcement, departments)
  return {
    read: to.filter((d) => announcement.readBy[d]),
    unread: to.filter((d) => !announcement.readBy[d]),
  }
}

export function audienceLabel(announcement, departments) {
  if (announcement.audience === 'all') return 'All departments'
  const to = recipients(announcement, departments)
  return to.length <= 3 ? to.join(', ') : `${to.length} departments`
}
