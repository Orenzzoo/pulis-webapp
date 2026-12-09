// Documents and requests every role reads and writes (placeholder data until the API).
// Names and numbers are made up.

// The station's official departments (confirmed by the team, 2026-12-04).
export const DEPARTMENTS = [
  'Admin Dept', 'PCR Dept', 'Logistics Dept', 'Police Clearance Dept', 'TOC Dept', 'Inves Dept',
  'HRAU Dept', 'WCPD Dept', 'Operations Dept',
]

// The Chief of Police's office: not a department, but it chats with every department and can be
// the last stop on a document's path. One name everywhere, defined with the path rules.
export { CHIEF_STOP as CHIEF_OFFICE } from '../utils/routes.js'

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
  { id: 'REQ-0231', title: 'Certificate of Employment', department: 'Inves Dept', requester: 'PSSg Reyes', due: at(0, 15), urgent: true, status: 'pending', history: logged(0) },
  { id: 'REQ-0230', title: 'Duty Roster – December', department: 'Operations Dept', requester: 'PLt Navarro', due: at(0, 17), urgent: true, status: 'in_progress', history: logged(-1, [{ at: at(0, 8), by: 'Admin Staff', action: 'Started preparing' }]) },
  { id: 'REQ-0232', title: 'Leave records – PCpl Domingo', department: 'HRAU Dept', requester: 'PMSg Castillo', due: at(-1, 17), urgent: false, status: 'pending', history: logged(-3) },
  { id: 'REQ-0229', title: 'Service Record – PSSg Reyes', department: 'HRAU Dept', requester: 'PEMS Aquino', due: at(1), urgent: false, status: 'pending', history: logged(-1) },
  { id: 'REQ-0228', title: 'Leave Form Copies (x3)', department: 'TOC Dept', requester: 'Pat Flores', due: at(2), urgent: false, status: 'pending', history: logged(-1) },
  { id: 'REQ-0227', title: 'Memo No. 114 s. 2026', department: 'Inves Dept', requester: 'PCpt Soriano', due: at(3), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0226', title: 'Firearms Inventory Report', department: 'Logistics Dept', requester: 'PSMS Lim', due: at(4), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0225', title: 'Training Attendance Sheet', department: 'PCR Dept', requester: 'PCpl Manalo', due: at(5), urgent: false, status: 'pending', history: logged(-2) },
  { id: 'REQ-0224', title: 'Special Order No. 87', department: 'Operations Dept', requester: 'PLt Valdez', due: at(-2), urgent: false, status: 'released', documentId: 'DOC-549', history: logged(-4, [{ at: at(-2, 14), by: 'Admin Staff', action: 'Released with DOC-549' }]) },
  { id: 'REQ-0223', title: 'Personal data sheet – PCpl Torres', department: 'Police Clearance Dept', requester: 'NUP Rivera', due: at(-3), urgent: false, status: 'declined', declineReason: 'Request must come from the personnel concerned or HRAU Dept.', history: logged(-5, [{ at: at(-4, 10), by: 'Admin Staff', action: 'Declined' }]) },
  { id: 'REQ-0221', title: 'Memo: Updated Duty Hours for Desk Officers', department: 'PCR Dept', requester: 'PCpl PCR Staff', due: at(-4), urgent: false, status: 'released', documentId: 'DOC-544', history: logged(-6, [{ at: at(-5, 13), by: 'Admin Staff', action: 'Released with DOC-544' }]) },
  // Admin asking another department, and two departments asking each other
  { id: 'REQ-0233', title: 'Service record – PCpl Domingo', department: 'Admin Dept', to: 'HRAU Dept', requester: 'PSSg Admin Staff', due: at(2), urgent: false, status: 'pending', history: logged(0) },
  { id: 'REQ-0234', title: 'Blotter extract – Case 2026-118', department: 'WCPD Dept', to: 'Inves Dept', requester: 'PCpl Santos', due: at(1), urgent: false, status: 'in_progress', history: logged(-1, [{ at: at(0, 9), by: 'Inves Staff', action: 'Started preparing' }]) },
].map((r) => ({ to: 'Admin Dept', documentId: null, releasedPhysically: false, declineReason: '', purpose: '', createdAt: r.history[0].at, ...r }))

// Status trail for a mock document: each step happened `days` ago at `hour`.
function trail(steps) {
  return steps.map(([days, hour, by, action]) => ({ at: at(days, hour), by, action }))
}

// One stop on a document's path (see utils/routes.js). `days`/`hour` only for stops already acted on.
function stop(dept, state, days, hour, by = '', note = '') {
  return { dept, state, by, note, at: days === undefined ? '' : at(days, hour) }
}

// status: in_review -> validating -> approved | declined -> released (see utils/documents.js)
// Documents with a `route` follow their path instead: on_route -> returned | ready -> printed.
export const DOCUMENTS = [
  { id: 'DOC-556', type: 'report', title: 'Vehicle Repair Request – Mobile 3', refNo: 'LOG-VR-14', department: 'Logistics Dept', uploadedBy: 'PSMS Lim', status: 'returned',
    declineReason: 'Attach the repair shop quotation before we can approve.',
    route: { round: 1, stops: [stop('Admin Dept', 'returned', -1, 11, 'Admin Staff', 'Attach the repair shop quotation before we can approve.'), stop('Office of the Chief', 'waiting')] },
    history: trail([[-1, 9, 'PSMS Lim', 'Sent along a path: Admin Dept → Chief of Police'], [-1, 11, 'Admin Staff', 'Returned by Admin Dept: Attach the repair shop quotation before we can approve.']]) },
  { id: 'DOC-555', type: 'memorandum', title: 'Community Outreach Program – January', refNo: 'PCR-M 2026-12', department: 'PCR Dept', uploadedBy: 'PCpl PCR Staff', status: 'ready',
    route: { round: 1, stops: [stop('Operations Dept', 'approved', -3, 10, 'PLt Valdez'), stop('Admin Dept', 'approved', -2, 14, 'Admin Staff'), stop('Office of the Chief', 'approved', -1, 9, 'PCol Station Chief')] },
    history: trail([[-4, 15, 'PCpl PCR Staff', 'Sent along a path: Operations Dept → Admin Dept → Chief of Police'], [-3, 10, 'PLt Valdez', 'Approved for Operations Dept'], [-2, 14, 'Admin Staff', 'Approved for Admin Dept'], [-1, 9, 'PCol Station Chief', 'Approved for Chief of Police'], [-1, 9, 'PCol Station Chief', 'All approved, back to sender to print']]) },
  { id: 'DOC-554', type: 'directive', title: 'Holiday Deployment Plan', refNo: 'OPS-P 2026-07', department: 'Operations Dept', uploadedBy: 'PLt Navarro', status: 'on_route',
    route: { round: 1, stops: [stop('Admin Dept', 'approved', -1, 15, 'Admin Staff'), stop('Office of the Chief', 'current')] },
    history: trail([[-1, 10, 'PLt Navarro', 'Sent along a path: Admin Dept → Chief of Police'], [-1, 15, 'Admin Staff', 'Approved for Admin Dept']]) },
  { id: 'DOC-553', type: 'special_order', title: 'Request for Detail Order – PSSg Reyes', refNo: 'INV-DO-31', department: 'Inves Dept', uploadedBy: 'PSSg Reyes', status: 'on_route',
    route: { round: 1, stops: [stop('HRAU Dept', 'approved', 0, 8, 'PEMS Aquino'), stop('Admin Dept', 'current'), stop('Office of the Chief', 'waiting')] },
    history: trail([[-1, 16, 'PSSg Reyes', 'Sent along a path: HRAU Dept → Admin Dept → Chief of Police'], [0, 8, 'PEMS Aquino', 'Approved for HRAU Dept']]) },
  { id: 'DOC-552', type: 'memorandum', title: 'Memorandum Order 22-118', refNo: 'MO 22-118', department: 'Admin Dept', uploadedBy: 'PLtCol Ramos', status: 'released',
    history: trail([[0, 9, 'PLtCol Ramos', 'Uploaded'], [0, 9, 'Admin Staff', 'Started validation'], [0, 10, 'Admin Staff', 'Approved'], [0, 10, 'Admin Staff', 'Released']]) },
  { id: 'DOC-551', type: 'report', title: 'Spot Report – Brgy. Tungkong Mangga', refNo: 'SR-2026-311', department: 'Operations Dept', uploadedBy: 'PLt Navarro', status: 'in_review',
    history: trail([[0, 8, 'PLt Navarro', 'Uploaded']]) },
  { id: 'DOC-550', type: 'report', title: 'Weekly Accomplishment Report', refNo: 'WAR-47', department: 'Inves Dept', uploadedBy: 'PSSg Reyes', status: 'validating',
    history: trail([[0, 6, 'PSSg Reyes', 'Uploaded'], [0, 8, 'Admin Staff', 'Started validation']]) },
  { id: 'DOC-549', type: 'special_order', title: 'Special Order No. 87', refNo: 'SO 87 s. 2026', department: 'Operations Dept', uploadedBy: 'PLt Valdez', status: 'released',
    history: trail([[-3, 15, 'PLt Valdez', 'Uploaded'], [-3, 16, 'Admin Staff', 'Started validation'], [-3, 16, 'Admin Staff', 'Approved'], [-2, 14, 'Admin Staff', 'Released']]) },
  { id: 'DOC-548', type: 'personnel_record', title: 'Service Record – PSSg Reyes', refNo: 'SR-P-1004', department: 'HRAU Dept', uploadedBy: 'PEMS Aquino', status: 'approved',
    history: trail([[-2, 11, 'PEMS Aquino', 'Uploaded'], [-2, 13, 'Admin Staff', 'Started validation'], [-1, 9, 'Admin Staff', 'Approved']]) },
  { id: 'DOC-547', type: 'directive', title: 'Directive: Holiday Security Deployment', refNo: 'DIR 2026-19', department: 'Admin Dept', uploadedBy: 'PLtCol Ramos', status: 'released',
    history: trail([[-3, 10, 'PLtCol Ramos', 'Uploaded'], [-3, 11, 'Admin Staff', 'Started validation'], [-3, 11, 'Admin Staff', 'Approved'], [-3, 12, 'Admin Staff', 'Released']]) },
  { id: 'DOC-546', type: 'report', title: 'Fuel Consumption Report – October', refNo: 'FCR-10', department: 'Logistics Dept', uploadedBy: 'PSMS Lim', status: 'declined',
    declineReason: 'Missing the signed approval of the Logistics chief. Re-upload the signed copy.',
    history: trail([[-4, 9, 'PSMS Lim', 'Uploaded'], [-4, 10, 'Admin Staff', 'Started validation'], [-3, 15, 'Admin Staff', 'Declined']]) },
  { id: 'DOC-545', type: 'personnel_record', title: 'Leave Application – PCpl Domingo', refNo: 'LA-2026-088', department: 'Admin Dept', uploadedBy: 'Admin Staff', status: 'validating',
    history: trail([[-1, 10, 'Admin Staff', 'Uploaded'], [-1, 14, 'Admin Staff', 'Started validation']]) },
  { id: 'DOC-544', type: 'memorandum', title: 'Memo: Updated Duty Hours for Desk Officers', refNo: 'ADM-M 2026-31', department: 'Admin Dept', uploadedBy: 'Admin Staff', status: 'released',
    history: trail([[-5, 9, 'Admin Staff', 'Uploaded'], [-5, 10, 'Admin Staff', 'Started validation'], [-5, 11, 'Admin Staff', 'Approved'], [-5, 13, 'Admin Staff', 'Released']]) },
  { id: 'DOC-543', type: 'report', title: 'PCR Accomplishment Report – November', refNo: 'PCR-AR-11', department: 'PCR Dept', uploadedBy: 'PCpl PCR Staff', status: 'approved',
    history: trail([[-2, 16, 'PCpl PCR Staff', 'Uploaded'], [-1, 10, 'Admin Staff', 'Started validation'], [-1, 15, 'Admin Staff', 'Approved']]) },
].map((d) => ({ file: null, route: null, declineReason: '', notes: '', createdAt: d.history[0].at, updatedAt: d.history.at(-1).at, ...d }))
