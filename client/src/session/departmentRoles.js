// The departments that only need the shared pages for now: Documents (home), Messages and
// Announcements. Each gets a demo login and its own section of the app at /<slug>.
// Names below are made up.
export const DEPARTMENT_ROLES = [
  { slug: 'logistics', department: 'Logistics Dept', role: 'Logistics', username: 'logistics.staff', rank: 'PSMS', firstName: 'Logistics', lastName: 'Staff' },
  { slug: 'clearance', department: 'Police Clearance Dept', role: 'Police Clearance', username: 'clearance.staff', rank: 'NUP', firstName: 'Clearance', lastName: 'Staff' },
  { slug: 'toc', department: 'TOC Dept', role: 'TOC', username: 'toc.staff', rank: 'Pat', firstName: 'TOC', lastName: 'Staff' },
  { slug: 'inves', department: 'Inves Dept', role: 'Inves', username: 'inves.staff', rank: 'PSSg', firstName: 'Inves', lastName: 'Staff' },
  { slug: 'hrau', department: 'HRAU Dept', role: 'HRAU', username: 'hrau.staff', rank: 'PEMS', firstName: 'HRAU', lastName: 'Staff' },
  { slug: 'wcpd', department: 'WCPD Dept', role: 'WCPD', username: 'wcpd.staff', rank: 'PCpl', firstName: 'WCPD', lastName: 'Staff' },
]
