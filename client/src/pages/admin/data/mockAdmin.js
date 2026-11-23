// Placeholder data until the backend is ready.

export const SHIFTS = [
  { id: 'alpha', name: 'Batch Alpha', start: 6, end: 14, color: '#1d4ed8' },
  { id: 'bravo', name: 'Batch Bravo', start: 14, end: 22, color: '#d97706' },
  { id: 'charlie', name: 'Batch Charlie', start: 22, end: 6, color: '#4338ca' },
  { id: 'desk', name: 'Desk Duty', start: 8, end: 17, color: '#0f766e' },
]

const RANKS = ['PCpl', 'PSSg', 'PMSg', 'Pat', 'PSMS', 'PEMS', 'PLt', 'PCpt']
const LAST = [
  'Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Bautista', 'Villanueva', 'Ramos',
  'Aquino', 'Castillo', 'Flores', 'Navarro', 'Torres', 'Domingo', 'Gonzales', 'Lopez',
  'Mercado', 'Pascual', 'Salazar', 'Valdez', 'Aguilar', 'Cruz', 'Del Rosario', 'Manalo',
  'Soriano', 'Tolentino', 'Lim', 'Rivera',
]
const FIRST = [
  'Juan', 'Maria', 'Jose', 'Ana', 'Mark', 'Kristine', 'Paolo', 'Liza', 'Ramon', 'Grace',
  'Carlo', 'Joy', 'Miguel', 'Rhea', 'Andres', 'Camille',
]
const UNITS = ['Patrol', 'Investigation', 'Traffic', 'Intelligence', 'Admin', 'WCPD']

// 56 personnel: 4 absent, 2 AWOL, the rest on duty (matches the mockup counts).
const SHIFT_SPLIT = [
  ['alpha', 16],
  ['bravo', 16],
  ['charlie', 14],
  ['desk', 10],
]

export const PERSONNEL = (() => {
  const list = []
  let i = 0
  for (const [shiftId, count] of SHIFT_SPLIT) {
    for (let n = 0; n < count; n++, i++) {
      let status = 'on-duty'
      if ([3, 19, 33, 47].includes(i)) status = 'absent'
      if ([11, 40].includes(i)) status = 'awol'
      list.push({
        id: `P-${String(1001 + i)}`,
        rank: RANKS[(i * 3) % RANKS.length],
        name: `${FIRST[(i * 5) % FIRST.length]} ${LAST[(i * 7) % LAST.length]}`,
        unit: UNITS[i % UNITS.length],
        status,
        shiftId,
      })
    }
  }
  return list
})()

export const DEPARTMENTS = [
  'Investigation (SIDMS)', 'Patrol', 'Traffic', 'Intelligence', 'WCPD', 'Logistics',
  'Finance', 'Operations', 'Office of the Chief of Police', 'HRDD',
]

export const DOC_TYPES = [
  { id: 'memorandum', label: 'Memorandum' },
  { id: 'directive', label: 'Directive' },
  { id: 'special_order', label: 'Special Order' },
  { id: 'personnel_record', label: 'Personnel Record' },
  { id: 'report', label: 'Report' },
  { id: 'issue_document', label: 'Issue Document' },
]

// ISO timestamp `days` from today at `hour`:00, so sorting and "overdue" work on any date.
function at(days, hour = 17) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(hour, 0, 0, 0)
  return d.toISOString()
}

function logged(days, extra = []) {
  return [{ at: at(days, 9), by: 'Admin Staff', action: 'Logged request' }, ...extra]
}

export const REQUESTS = [
  { id: 'REQ-0231', title: 'Certificate of Employment', department: 'Investigation (SIDMS)', requester: 'PSSg Reyes', due: at(0, 15), urgent: true, status: 'pending', history: logged(0) },
  { id: 'REQ-0230', title: 'Duty Roster – December', department: 'Patrol', requester: 'PLt Navarro', due: at(0, 17), urgent: true, status: 'in_progress', history: logged(-1, [{ at: at(0, 8), by: 'Admin Staff', action: 'Started preparing' }]) },
  { id: 'REQ-0232', title: 'Leave records – PCpl Domingo', department: 'HRDD', requester: 'PMSg Castillo', due: at(-1, 17), urgent: false, status: 'pending', history: logged(-3) },
  { id: 'REQ-0229', title: 'Service Record – PSSg Reyes', department: 'HRDD', requester: 'PEMS Aquino', due: at(1), urgent: false, status: 'pending', history: logged(-1) },
  { id: 'REQ-0228', title: 'Leave Form Copies (x3)', department: 'Traffic', requester: 'Pat Flores', due: at(2), urgent: false, status: 'pending', history: logged(-1) },
  { id: 'REQ-0227', title: 'Memo No. 114 s. 2026', department: 'Intelligence', requester: 'PCpt Soriano', due: at(3), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0226', title: 'Firearms Inventory Report', department: 'Logistics', requester: 'PSMS Lim', due: at(4), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0225', title: 'Training Attendance Sheet', department: 'WCPD', requester: 'PCpl Manalo', due: at(5), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0224', title: 'Special Order No. 87', department: 'Operations', requester: 'PLt Valdez', due: at(-2), urgent: false, status: 'released', documentId: 'DOC-549', history: logged(-4, [{ at: at(-2, 14), by: 'Admin Staff', action: 'Released with DOC-549' }]) },
  { id: 'REQ-0223', title: 'Personal data sheet – PCpl Torres', department: 'Finance', requester: 'NUP Rivera', due: at(-3), urgent: false, status: 'declined', declineReason: 'Request must come from the personnel concerned or HRDD.', history: logged(-5, [{ at: at(-4, 10), by: 'Admin Staff', action: 'Declined' }]) },
].map((r) => ({ documentId: null, releasedPhysically: false, declineReason: '', createdAt: r.history[0].at, ...r }))

export const PERSONNEL_ISSUES = [
  { id: 'ISS-071', title: 'AWOL notice – PCpl Santos', type: 'AWOL', filed: 'Today' },
  { id: 'ISS-070', title: 'Sick leave – Pat Garcia', type: 'Leave', filed: 'Yesterday' },
  { id: 'ISS-069', title: 'Incident report – late reporting', type: 'Incident', filed: 'Nov 21' },
  { id: 'ISS-068', title: 'Uniform violation – PSSg Lopez', type: 'Admin', filed: 'Nov 20' },
]

// Status trail for a mock document: each step happened `days` ago at `hour`.
function trail(steps) {
  return steps.map(([days, hour, by, action]) => ({ at: at(days, hour), by, action }))
}

// status: in_review -> validating -> approved | declined -> released (see utils/documents.js)
export const DOCUMENTS = [
  { id: 'DOC-552', type: 'memorandum', title: 'Memorandum Order 22-118', refNo: 'MO 22-118', department: 'Office of the Chief of Police', uploadedBy: 'PLtCol Ramos', status: 'released',
    history: trail([[0, 9, 'PLtCol Ramos', 'Uploaded'], [0, 9, 'Admin Staff', 'Started validation'], [0, 10, 'Admin Staff', 'Approved'], [0, 10, 'Admin Staff', 'Released']]) },
  { id: 'DOC-551', type: 'report', title: 'Spot Report – Brgy. Tungkong Mangga', refNo: 'SR-2026-311', department: 'Patrol', uploadedBy: 'PLt Navarro', status: 'in_review',
    history: trail([[0, 8, 'PLt Navarro', 'Uploaded']]) },
  { id: 'DOC-550', type: 'report', title: 'Weekly Accomplishment Report', refNo: 'WAR-47', department: 'Investigation (SIDMS)', uploadedBy: 'PSSg Reyes', status: 'validating',
    history: trail([[0, 6, 'PSSg Reyes', 'Uploaded'], [0, 8, 'Admin Staff', 'Started validation']]) },
  { id: 'DOC-549', type: 'special_order', title: 'Special Order No. 87', refNo: 'SO 87 s. 2026', department: 'Operations', uploadedBy: 'PLt Valdez', status: 'released',
    history: trail([[-3, 15, 'PLt Valdez', 'Uploaded'], [-3, 16, 'Admin Staff', 'Started validation'], [-3, 16, 'Admin Staff', 'Approved'], [-2, 14, 'Admin Staff', 'Released']]) },
  { id: 'DOC-548', type: 'personnel_record', title: 'Service Record – PSSg Reyes', refNo: 'SR-P-1004', department: 'HRDD', uploadedBy: 'PEMS Aquino', status: 'approved',
    history: trail([[-2, 11, 'PEMS Aquino', 'Uploaded'], [-2, 13, 'Admin Staff', 'Started validation'], [-1, 9, 'Admin Staff', 'Approved']]) },
  { id: 'DOC-547', type: 'directive', title: 'Directive: Holiday Security Deployment', refNo: 'DIR 2026-19', department: 'Office of the Chief of Police', uploadedBy: 'PLtCol Ramos', status: 'released',
    history: trail([[-3, 10, 'PLtCol Ramos', 'Uploaded'], [-3, 11, 'Admin Staff', 'Started validation'], [-3, 11, 'Admin Staff', 'Approved'], [-3, 12, 'Admin Staff', 'Released']]) },
  { id: 'DOC-546', type: 'report', title: 'Fuel Consumption Report – October', refNo: 'FCR-10', department: 'Logistics', uploadedBy: 'PSMS Lim', status: 'declined',
    declineReason: 'Missing the signed approval of the Logistics chief. Re-upload the signed copy.',
    history: trail([[-4, 9, 'PSMS Lim', 'Uploaded'], [-4, 10, 'Admin Staff', 'Started validation'], [-3, 15, 'Admin Staff', 'Declined']]) },
  { id: 'DOC-545', type: 'personnel_record', title: 'Leave Application – PCpl Domingo', refNo: 'LA-2026-088', department: 'Admin Department', uploadedBy: 'Admin Staff', status: 'validating',
    history: trail([[-1, 10, 'Admin Staff', 'Uploaded'], [-1, 14, 'Admin Staff', 'Started validation']]) },
  { id: 'DOC-544', type: 'memorandum', title: 'Memo: Updated Duty Hours for Desk Officers', refNo: 'ADM-M 2026-31', department: 'Admin Department', uploadedBy: 'Admin Staff', status: 'released',
    history: trail([[-5, 9, 'Admin Staff', 'Uploaded'], [-5, 10, 'Admin Staff', 'Started validation'], [-5, 11, 'Admin Staff', 'Approved'], [-5, 13, 'Admin Staff', 'Released']]) },
].map((d) => ({ file: null, declineReason: '', notes: '', createdAt: d.history[0].at, updatedAt: d.history.at(-1).at, ...d }))

// Signed-in account (mock until auth exists). Fake details only.
export const ACCOUNT = {
  username: 'admin.staff',
  rank: 'PSSg',
  firstName: 'Admin',
  lastName: 'Staff',
  email: 'admin.staff@pulis.local',
  mobile: '',
  department: 'Admin Department',
  role: 'Admin',
}
