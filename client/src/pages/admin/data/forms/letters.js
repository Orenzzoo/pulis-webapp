// Memos and letters on the station letterhead.
import { SIGNATORY, STATION, inclusiveDays, longDate, paragraphs, person, spelled } from './shared.js'

const RANK = { key: 'rank', label: 'Rank', type: 'text', placeholder: 'e.g. PSSg', required: true }

const memoFields = (rows) => ({
  type: 'fields', colon: true, indent: 24, labelW: 80, size: 11.5, rowGap: 6, rows,
})

// "March 12–13, 2026" when the dates share a month, otherwise the full range.
function dateRange(from, to) {
  if (!to || from === to) return longDate(from)
  const [a, b] = [new Date(`${from}T00:00:00`), new Date(`${to}T00:00:00`)]
  if (a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()) {
    const month = a.toLocaleDateString('en-PH', { month: 'long' })
    const days = inclusiveDays(from, to) === 2 ? `${a.getDate()} & ${b.getDate()}` : `${a.getDate()}–${b.getDate()}`
    return `${month} ${days}, ${a.getFullYear()}`
  }
  return `${longDate(from)} to ${longDate(to)}`
}

export const LETTER_TEMPLATES = [
  {
    id: 'memo',
    name: 'Memorandum',
    description: 'Internal memo with FOR / THRU / FROM / SUBJECT header, numbered paragraphs and signatory.',
    category: 'Memos and letters',
    docType: 'memorandum',
    fields: [
      { key: 'memoNo', label: 'Office code / memo no.', type: 'text', placeholder: 'e.g. SJDMCPS-Admin' },
      { key: 'date', label: 'Date', type: 'date', required: true, today: true },
      { key: 'for', label: 'For', type: 'text', placeholder: 'e.g. The Chief of Police (Attn: Chief, Admin Section)', required: true },
      { key: 'thru', label: 'Thru', type: 'text', placeholder: 'e.g. The Chief, Operations Section' },
      { key: 'from', label: 'From', type: 'text', placeholder: 'e.g. The Chief, Investigation Section', required: true },
      { key: 'subject', label: 'Subject', type: 'text', placeholder: 'e.g. Augmentation Personnel, Request for -', required: true },
      { key: 'body', label: 'Body', type: 'textarea', rows: 8, required: true, placeholder: 'One paragraph per block, separated by a blank line. Each one is numbered.' },
      { key: 'closing', label: 'Closing line', type: 'text', placeholder: 'e.g. Further request favorable action.' },
      { key: 'signingFor', label: 'Signing for', type: 'text', placeholder: 'e.g. FOR THE CHIEF, INVESTIGATION SECTION:' },
      ...SIGNATORY,
    ],
    title: (v) => `Memo: ${v.subject}`,
    refNo: (v) => v.memoNo,
    blocks: (v) => [
      ...(v.memoNo ? [{ type: 'para', text: v.memoNo, size: 11.5, gap: 12 }] : []),
      { type: 'heading', text: 'MEMORANDUM', align: 'left', size: 12.5, gap: 14 },
      memoFields([
        ['FOR', v.for],
        ...(v.thru ? [['THRU', v.thru]] : []),
        ['FROM', v.from],
        ['SUBJECT', v.subject],
        ['DATE', longDate(v.date)],
      ]),
      { type: 'rule', double: true },
      ...paragraphs(v.body).map((text, i) => ({ type: 'item', marker: `${i + 1}.`, text, markerW: 30, gap: 10 })),
      ...(v.closing ? [{ type: 'para', text: v.closing, size: 11.5, indent: 30 }] : []),
      ...(v.signingFor ? [{ type: 'para', text: v.signingFor, size: 11.5, indent: 30 }] : []),
      { type: 'signature', name: v.signatory, title: v.signatoryTitle, line: false, width: 200 },
    ],
  },
  {
    id: 'leave',
    name: 'Request for Leave',
    description: 'Memo asking the Chief of Police to grant mandatory, vacation, sick or special leave.',
    category: 'Memos and letters',
    docType: 'personnel_record',
    fields: [
      { key: 'name', label: 'Full name', type: 'text', placeholder: 'First M. Last', required: true },
      { key: 'rankTitle', label: 'Rank (spelled out)', type: 'text', placeholder: 'e.g. Police Staff Sergeant', required: true },
      { key: 'for', label: 'For', type: 'text', placeholder: 'e.g. Chief of Police (Attn: Chief, Admin Section)', required: true },
      { key: 'thru', label: 'Thru', type: 'text', placeholder: 'e.g. Chief, Operations Section' },
      { key: 'leaveType', label: 'Type of leave', type: 'select', options: ['Mandatory leave', 'Vacation leave', 'Sick leave', 'Special privilege leave', 'Maternity leave', 'Paternity leave'], required: true },
      { key: 'from', label: 'From', type: 'date', required: true },
      { key: 'to', label: 'To', type: 'date', required: true },
      { key: 'reason', label: 'Reason', type: 'text', placeholder: 'e.g. attend to an important family matter' },
      { key: 'address', label: 'Address while on leave', type: 'text', required: true },
      { key: 'filed', label: 'Date filed', type: 'date', required: true, today: true },
    ],
    validate: (v) => (v.from && v.to && v.to < v.from ? { to: 'Must be on or after the start date' } : {}),
    title: (v) => `Leave Request – ${v.rankTitle} ${v.name}`,
    blocks: (v) => {
      const days = inclusiveDays(v.from, v.to)
      const type = v.leaveType.replace(/\bleave\b/i, 'Leave').replace(/^./, (c) => c.toUpperCase())
      const subject = `Request for ${spelled(days)} day${days === 1 ? '' : 's'} ${type}`
      return [
        { type: 'heading', text: 'MEMORANDUM', align: 'left', size: 12.5, gap: 14 },
        memoFields([
          ['FOR', v.for],
          ...(v.thru ? [['THRU', v.thru]] : []),
          ['SUBJECT', subject],
          ['DATE', longDate(v.filed)],
        ]),
        { type: 'rule', double: true },
        {
          type: 'para', indent: 30, size: 11.5,
          text: `1.  Respectfully request that the undersigned be granted ${spelled(days)} day${days === 1 ? '' : 's'} ${type} effective ${dateRange(v.from, v.to)}${v.reason ? ` to ${v.reason.replace(/\.$/, '')}` : ''}.`,
        },
        { type: 'para', indent: 30, size: 11.5, text: `2.  Address while on leave is ${v.address.replace(/\.$/, '')}.` },
        { type: 'para', indent: 30, size: 11.5, text: '3.  For consideration and approval.' },
        { type: 'signature', name: v.name, title: v.rankTitle, line: false, width: 200 },
        { type: 'signature', align: 'left', name: '', title: 'Approved / Disapproved', space: 50 },
      ]
    },
  },
  {
    id: 'commendation',
    name: 'Commendation',
    description: 'Letter commending personnel for a job well done. Becomes part of their personnel file.',
    category: 'Memos and letters',
    docType: 'personnel_record',
    fields: [
      { key: 'to', label: 'To (rank and name, one per line)', type: 'textarea', rows: 4, placeholder: 'PMAJ Juan M. Dela Cruz\nPSSg Maria L. Santos', required: true },
      { key: 'date', label: 'Date', type: 'date', required: true, today: true },
      { key: 'citation', label: 'What they are commended for', type: 'textarea', rows: 4, required: true, placeholder: 'e.g. For the excellent performance of duty you have rendered that made ...' },
      ...SIGNATORY,
    ],
    title: (v) => `Commendation – ${v.to.split('\n')[0].trim()}${v.to.trim().includes('\n') ? ' and others' : ''}`,
    blocks: (v) => [
      memoFields([
        ['SUBJECT', 'COMMENDATION', { bold: true }],
        ['TO', v.to],
        ['DATE', longDate(v.date)],
      ]),
      { type: 'rule', double: true },
      { type: 'para', indent: 36, text: `1.  ${v.citation.replace(/\s+/g, ' ')}` },
      { type: 'para', indent: 36, text: '2.  With this, I commend you for a job well done. Rest assured that your professionalism and dedication to duty will be cherished.' },
      { type: 'para', indent: 36, text: '3.  My warm congratulations and carry on the good works.' },
      { type: 'para', indent: 36, text: '4.  This commendation will form part of your Police Personnel File (PPF).' },
      { type: 'signature', name: v.signatory, title: v.signatoryTitle, line: false, width: 200, space: 50 },
    ],
  },
  {
    id: 'coe',
    name: 'Certificate of Employment',
    description: 'Certifies that a member is with the station, for loans, visas and the like.',
    category: 'Memos and letters',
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
        text: `This is to certify that ${person(v).toUpperCase()} is a bona fide member of the Philippine National Police, presently assigned at the ${STATION} as ${v.designation}, and has been in the service since ${longDate(v.since)} up to the present.`,
      },
      {
        type: 'para',
        text: `This certification is issued upon the request of the above-named personnel for ${v.purpose}.`,
      },
      { type: 'para', text: `Issued this ${longDate(v.issued)} at San Jose del Monte City, Bulacan.` },
      { type: 'signature', name: v.signatory, title: v.signatoryTitle },
    ],
  },
]
