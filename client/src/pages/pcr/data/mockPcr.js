// Placeholder data for the PCR (Police Community Relations) role. Names are made up.

// Starting list; still to confirm with the PCR Dept which activity types they report.
export const ACTIVITY_TYPES = [
  'Barangay visitation',
  'School lecture / symposium',
  'Community dialogue (Ugnayan)',
  'Information drive / leaflet distribution',
  'Coordination meeting',
  'Outreach / feeding program',
  'Other',
]

// Suggestions for name fields. Replaced by the personnel API later.
export const ROSTER = [
  'PCpl PCR Staff', 'PMSg Liza Aguilar', 'PSSg Paolo Castillo', 'PCpl Camille Cruz',
  'PCpl Grace Torres', 'Pat Joy Rivera', 'Pat Kristine Flores', 'Pat Rhea Gonzales',
  'PLt Jose Mercado', 'PCpt Ana Tolentino',
]

// "YYYY-MM-DD" for `days` from today, in local time.
function day(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function sent(days, hour) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

export const REPORTS = [
  {
    id: 'PCR-0031', date: day(-1), preparedBy: 'PCpl PCR Staff', notedBy: 'PCpt Ana Tolentino', submittedAt: sent(-1, 17),
    activities: [
      {
        time: '09:00', type: 'School lecture / symposium', topic: 'Anti-bullying and online safety',
        venue: 'Muzon National High School', participants: '120 Grade 9 students',
        personnel: ['PCpl Camille Cruz', 'Pat Joy Rivera'], details: 'Discussed reporting channels and the station hotline.',
      },
      {
        time: '14:00', type: 'Barangay visitation', topic: 'Crime prevention tips',
        venue: 'Brgy. Kaypian barangay hall', participants: 'Barangay officials and tanods',
        personnel: ['PSSg Paolo Castillo'], details: '',
      },
    ],
  },
  {
    id: 'PCR-0030', date: day(-2), preparedBy: 'PCpl PCR Staff', notedBy: 'PCpt Ana Tolentino', submittedAt: sent(-2, 17),
    activities: [
      {
        time: '10:00', type: 'Information drive / leaflet distribution', topic: 'Holiday season safety',
        venue: 'Gaya-Gaya public market', participants: 'Vendors and shoppers (about 300 leaflets)',
        personnel: ['Pat Kristine Flores', 'Pat Rhea Gonzales'], details: '',
      },
    ],
  },
  {
    id: 'PCR-0029', date: day(-3), preparedBy: 'PCpl PCR Staff', notedBy: 'PCpt Ana Tolentino', submittedAt: sent(-3, 18),
    activities: [
      {
        time: '08:30', type: 'Coordination meeting', topic: 'Barangay peace and order council',
        venue: 'Brgy. Muzon barangay hall', participants: 'Barangay captain and council members',
        personnel: ['PMSg Liza Aguilar'], details: 'Agreed on joint patrol schedule for the holidays.',
      },
      {
        time: '15:00', type: 'Outreach / feeding program', topic: 'Feeding program for children',
        venue: 'Brgy. Sapang Palay day care center', participants: 'About 60 children',
        personnel: ['PCpl Grace Torres', 'Pat Rhea Gonzales', 'Pat Joy Rivera'], details: '',
      },
    ],
  },
  {
    id: 'PCR-0028', date: day(-6), preparedBy: 'PMSg Liza Aguilar', notedBy: 'PCpt Ana Tolentino', submittedAt: sent(-6, 17),
    activities: [
      {
        time: '09:00', type: 'Community dialogue (Ugnayan)', topic: 'Ugnayan with tricycle drivers',
        venue: 'Brgy. Tungkong Mangga TODA terminal', participants: 'About 45 drivers',
        personnel: ['PSSg Paolo Castillo', 'Pat Kristine Flores'], details: '',
      },
    ],
  },
  {
    id: 'PCR-0027', date: day(-8), preparedBy: 'PCpl PCR Staff', notedBy: '', submittedAt: sent(-8, 17),
    activities: [
      {
        time: '13:00', type: 'School lecture / symposium', topic: 'Anti-illegal drugs awareness',
        venue: 'Citrus Elementary School', participants: '200 Grade 6 pupils',
        personnel: ['PCpl Camille Cruz'], details: '',
      },
    ],
  },
  {
    id: 'PCR-0026', date: day(-10), preparedBy: 'PCpl PCR Staff', notedBy: 'PCpt Ana Tolentino', submittedAt: sent(-10, 17),
    activities: [
      {
        time: '10:00', type: 'Barangay visitation', topic: 'Crime prevention and hotline info',
        venue: 'Brgy. Graceville', participants: 'Residents and purok leaders',
        personnel: ['Pat Joy Rivera', 'Pat Rhea Gonzales'], details: '',
      },
    ],
  },
]
