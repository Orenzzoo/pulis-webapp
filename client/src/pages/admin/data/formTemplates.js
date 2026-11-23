// Fillable forms. Each template lists its input fields and lays out the PDF as blocks
// (see utils/pdf.js). These are stand-in layouts: once the station hands over its actual
// forms, each template's `blocks` gets rebuilt to match the paper format.
//
// Field types: text, textarea, date, select (needs `options`). `required` defaults to false.

const longDate = (v) =>
  v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

const person = (v) => [v.rank, v.name].filter(Boolean).join(' ')

const RANK = { key: 'rank', label: 'Rank', type: 'text', placeholder: 'e.g. PSSg', required: true }
const SIGNATORY = [
  { key: 'signatory', label: 'Signatory (rank and name)', type: 'text', placeholder: 'e.g. PLtCol Juan Dela Cruz', required: true },
  { key: 'signatoryTitle', label: 'Signatory position', type: 'text', placeholder: 'e.g. Chief of Police', required: true },
]

export const FORM_TEMPLATES = [
  {
    id: 'coe',
    name: 'Certificate of Employment',
    description: 'Certifies that a member is with the station, for loans, visas and the like.',
    docType: 'personnel_record',
    fields: [
      { key: 'name', label: 'Full name', type: 'text', placeholder: 'First M. Last', required: true },
      RANK,
      { key: 'designation', label: 'Designation / unit', type: 'text', placeholder: 'e.g. Investigation (SIDMS)', required: true },
      { key: 'since', label: 'In service since', type: 'date', required: true },
      { key: 'purpose', label: 'Purpose', type: 'text', placeholder: 'e.g. bank loan application', required: true },
      { key: 'issued', label: 'Date issued', type: 'date', required: true, today: true },
      ...SIGNATORY,
    ],
    title: (v) => `Certificate of Employment – ${person(v)}`,
    blocks: (v) => [
      { type: 'heading', text: 'CERTIFICATE OF EMPLOYMENT' },
      { type: 'para', text: 'TO WHOM IT MAY CONCERN:' },
      {
        type: 'para',
        text: `This is to certify that ${person(v).toUpperCase()} is a bona fide member of the Philippine National Police, presently assigned at the San Jose del Monte City Police Station as ${v.designation}, and has been in the service since ${longDate(v.since)} up to the present.`,
      },
      {
        type: 'para',
        text: `This certification is issued upon the request of the above-named personnel for ${v.purpose}.`,
      },
      { type: 'para', text: `Issued this ${longDate(v.issued)} at San Jose del Monte City, Bulacan.` },
      { type: 'signature', name: v.signatory, title: v.signatoryTitle },
    ],
  },
  {
    id: 'leave',
    name: 'Application for Leave',
    description: 'Vacation, sick or special leave request routed to the Chief of Police.',
    docType: 'personnel_record',
    fields: [
      { key: 'name', label: 'Full name', type: 'text', placeholder: 'First M. Last', required: true },
      RANK,
      { key: 'unit', label: 'Unit / section', type: 'text', required: true },
      { key: 'leaveType', label: 'Type of leave', type: 'select', options: ['Vacation leave', 'Sick leave', 'Special privilege leave', 'Maternity leave', 'Paternity leave'], required: true },
      { key: 'from', label: 'From', type: 'date', required: true },
      { key: 'to', label: 'To', type: 'date', required: true },
      { key: 'address', label: 'Address while on leave', type: 'text' },
      { key: 'reason', label: 'Reason', type: 'textarea' },
      { key: 'filed', label: 'Date filed', type: 'date', required: true, today: true },
    ],
    validate: (v) => (v.from && v.to && v.to < v.from ? { to: 'Must be on or after the start date' } : {}),
    title: (v) => `Leave Application – ${person(v)}`,
    blocks: (v) => [
      { type: 'heading', text: 'APPLICATION FOR LEAVE' },
      {
        type: 'fields',
        rows: [
          ['Name', person(v)],
          ['Unit / section', v.unit],
          ['Type of leave', v.leaveType],
          ['Inclusive dates', `${longDate(v.from)} to ${longDate(v.to)} (${inclusiveDays(v.from, v.to)} day/s)`],
          ['Address while on leave', v.address || '—'],
          ['Date filed', longDate(v.filed)],
        ],
      },
      { type: 'label', text: 'Reason' },
      { type: 'para', text: v.reason || '—' },
      { type: 'signature', name: person(v), title: 'Applicant' },
      { type: 'signature', name: '', title: 'Approved / Disapproved – Chief of Police', align: 'left' },
    ],
  },
  {
    id: 'memo',
    name: 'Memorandum',
    description: 'Internal memo with FOR / FROM / SUBJECT header and free-form body.',
    docType: 'memorandum',
    fields: [
      { key: 'memoNo', label: 'Memo no.', type: 'text', placeholder: 'e.g. ADM-M 2026-32' },
      { key: 'date', label: 'Date', type: 'date', required: true, today: true },
      { key: 'for', label: 'For', type: 'text', placeholder: 'e.g. All Section Heads', required: true },
      { key: 'from', label: 'From', type: 'text', placeholder: 'e.g. Chief, Admin Section', required: true },
      { key: 'subject', label: 'Subject', type: 'text', required: true },
      { key: 'body', label: 'Body', type: 'textarea', rows: 8, required: true, placeholder: 'Separate paragraphs with a blank line.' },
      ...SIGNATORY,
    ],
    title: (v) => `Memo: ${v.subject}`,
    refNo: (v) => v.memoNo,
    blocks: (v) => [
      { type: 'heading', text: 'MEMORANDUM' },
      {
        type: 'fields',
        rows: [
          ...(v.memoNo ? [['Memo no.', v.memoNo]] : []),
          ['FOR', v.for],
          ['FROM', v.from],
          ['SUBJECT', v.subject],
          ['DATE', longDate(v.date)],
        ],
      },
      { type: 'rule' },
      ...v.body.split(/\n\s*\n/).map((text) => ({ type: 'para', text: text.trim() })),
      { type: 'signature', name: v.signatory, title: v.signatoryTitle },
    ],
  },
  {
    id: 'spot',
    name: 'Spot Report',
    description: 'First report of an incident: what, where, when, who, and the action taken.',
    docType: 'report',
    fields: [
      { key: 'reportNo', label: 'Report no.', type: 'text', placeholder: 'e.g. SR-2026-312' },
      { key: 'incident', label: 'Nature of incident', type: 'text', required: true },
      { key: 'date', label: 'Date of incident', type: 'date', required: true, today: true },
      { key: 'time', label: 'Time of incident', type: 'text', placeholder: 'e.g. 2:30 PM', required: true },
      { key: 'place', label: 'Place', type: 'text', placeholder: 'Barangay, street', required: true },
      { key: 'persons', label: 'Persons involved', type: 'textarea', rows: 2 },
      { key: 'narrative', label: 'Narrative', type: 'textarea', rows: 6, required: true },
      { key: 'action', label: 'Action taken', type: 'textarea', rows: 2 },
      { key: 'reporter', label: 'Reported by (rank and name)', type: 'text', required: true },
    ],
    title: (v) => `Spot Report – ${v.incident}`,
    refNo: (v) => v.reportNo,
    blocks: (v) => [
      { type: 'heading', text: 'SPOT REPORT' },
      {
        type: 'fields',
        rows: [
          ...(v.reportNo ? [['Report no.', v.reportNo]] : []),
          ['Nature of incident', v.incident],
          ['Date and time', `${longDate(v.date)}, ${v.time}`],
          ['Place', v.place],
          ['Persons involved', v.persons || '—'],
        ],
      },
      { type: 'label', text: 'Narrative' },
      ...v.narrative.split(/\n\s*\n/).map((text) => ({ type: 'para', text: text.trim() })),
      { type: 'label', text: 'Action taken' },
      { type: 'para', text: v.action || '—' },
      { type: 'signature', name: v.reporter, title: 'Reporting officer' },
    ],
  },
]

function inclusiveDays(from, to) {
  if (!from || !to) return 0
  return Math.round((new Date(to) - new Date(from)) / 86400000) + 1
}
