// Announcements from the Chief (placeholder data until the API). Names are made up.

function at(days, hour, minute = 0) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, minute, 0, 0)
  return d.toISOString()
}

const read = (days, hour, by) => ({ at: at(days, hour), by })

export const ANNOUNCEMENTS = [
  {
    id: 'ANN-0003',
    title: 'Holiday security deployment starts Dec 15',
    body: 'All departments: submit your available personnel for the holiday deployment to Operations by Dec 10. Leave requests for Dec 15 to Jan 2 need my approval.',
    priority: 'urgent',
    audience: 'all',
    postedBy: 'PCol Station Chief',
    postedAt: at(-1, 16, 30),
    readBy: {
      'Admin Dept': read(-1, 17, 'PSSg Admin Staff'),
      'Operations Dept': read(-1, 17, 'PLt Navarro'),
      'HRAU Dept': read(0, 8, 'PEMS Aquino'),
    },
  },
  {
    id: 'ANN-0002',
    title: 'Barangay safety forum this Saturday',
    body: 'Operations and PCR: coordinate the two personnel for the Brgy. Muzon forum. Send me a short report after the event.',
    priority: 'normal',
    audience: ['Operations Dept', 'PCR Dept'],
    postedBy: 'PCol Station Chief',
    postedAt: at(-2, 9, 15),
    readBy: {
      'Operations Dept': read(-2, 10, 'PLt Valdez'),
      'PCR Dept': read(-2, 11, 'PCpl Manalo'),
    },
  },
  {
    id: 'ANN-0001',
    title: 'Uniform inspection every Monday',
    body: 'Starting next week, all personnel report in complete uniform for the Monday formation at 7:30 AM.',
    priority: 'normal',
    audience: 'all',
    postedBy: 'PCol Station Chief',
    postedAt: at(-5, 8, 0),
    readBy: {
      'Admin Dept': read(-5, 9, 'PSSg Admin Staff'),
      'Operations Dept': read(-5, 9, 'PLt Navarro'),
      'PCR Dept': read(-5, 10, 'PCpl PCR Staff'),
      'Logistics Dept': read(-5, 10, 'PSMS Lim'),
      'Inves Dept': read(-4, 8, 'PSSg Reyes'),
      'HRAU Dept': read(-5, 11, 'PEMS Aquino'),
      'TOC Dept': read(-4, 9, 'Pat Flores'),
    },
  },
]
