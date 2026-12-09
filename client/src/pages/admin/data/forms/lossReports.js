// Police Report – Excerpt from Police Blotter, for a lost passport and a lost cellphone. Laid out
// like the two samples the Investigation Section handed over (Dec 2026): their own letterhead,
// blotter no. and date, the FOR RECORD line, the narrative, the reportee's and the duty
// investigator's signatures. The dropdowns and dates write the narrative (lossText.js).
// Names and numbers from the samples never go in the repo; real investigators' names go in the
// gitignored local/investigators.local.js (see localDefaults.js).
import { longDate, section } from './shared.js'
import { localList, withLocalDefaults } from './localDefaults.js'
import {
  ageOn,
  certification,
  passportClosing,
  passportNarrative,
  passportRecord,
  phoneNarrative,
  phoneRecord,
} from './lossText.js'

// Made-up names, used until local/investigators.local.js exists.
const INVESTIGATORS = localList('investigators', ['PCpl Juan Dela Cruz', 'PSSg Maria Santos', 'PMSg Pedro Reyes'])

const SEX = ['Male', 'Female']
const CIVIL = ['Single', 'Married', 'Widowed', 'Separated', 'Annulled']
const CITIZENSHIP = ['Filipino', 'Foreign national']
const NETWORKS = ['Smart', 'Globe', 'TNT', 'TM', 'DITO', 'GOMO', 'Sun']

const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })

const ENTRY = [
  section('Blotter entry'),
  text('blotterNo', 'Blotter entry no.', { required: true, placeholder: '2026-MM-NNNN' }),
  { key: 'recordedDate', label: 'Date recorded', type: 'date', today: true, required: true },
]

const reportee = ({ citizenship, employment }) => [
  section('Reportee'),
  text('name', 'Full name', { required: true, placeholder: 'e.g. DELA CRUZ, JUAN y Santos' }),
  { key: 'dob', label: 'Date of birth', type: 'date', required: true },
  {
    type: 'summary',
    label: 'Age',
    rows: (v) => [['Age on the date recorded', ageOn(v.dob, v.recordedDate) === '' ? '—' : `${ageOn(v.dob, v.recordedDate)} years old`]],
  },
  { key: 'sex', label: 'Sex', type: 'select', options: SEX, required: true },
  { key: 'civil', label: 'Civil status', type: 'select', options: CIVIL, required: true },
  ...(citizenship ? [{ key: 'citizenship', label: 'Citizenship', type: 'select', options: CITIZENSHIP, default: 'Filipino', required: true }] : []),
  text('birthplace', 'Place of birth', { required: true, placeholder: 'e.g. Sta. Maria, Bulacan' }),
  ...(employment ? [text('employment', 'Employment', { placeholder: 'e.g. employed, self-employed, student' })] : []),
  text('address', 'Present address', { required: true }),
  text('mobile', 'Mobile no.', { placeholder: 'e.g. 0917 123 4567' }),
]

const CERTIFICATION = [
  section('Certification'),
  { key: 'certDate', label: 'Date issued', type: 'date', today: true, required: true },
  { key: 'investigator', label: 'Duty investigator', type: 'select', options: INVESTIGATORS, required: true },
]

// The samples' letterhead: Regional Office 3 on the PNP line, and the station's address.
const HEADER = {
  type: 'header',
  lines: [
    ['Republic of the Philippines', { bold: true, size: 10 }],
    ['NATIONAL POLICE COMMISSION', { size: 10 }],
    ['PHILIPPINE NATIONAL POLICE, POLICE REGIONAL OFFICE 3', { size: 10 }],
    ['BULACAN POLICE PROVINCIAL OFFICE', { bold: true, size: 11 }],
    ['SAN JOSE DEL MONTE CITY POLICE STATION', { bold: true, size: 11 }],
    ['Poblacion, City of San Jose Del Monte, Bulacan', { size: 10 }],
  ],
  logos: { left: 'pnp', right: 'station' },
  logoH: 64,
  gap: 8,
}

// Everything above the narrative, the same on both reports.
const top = (v, forRecord) => [
  HEADER,
  { type: 'rule', double: true, gap: 22 },
  { type: 'heading', text: 'POLICE REPORT', size: 14, gap: 4 },
  { type: 'heading', text: 'EXCERPT FROM POLICE BLOTTER', size: 14, gap: 22 },
  { type: 'para', size: 11, bold: true, gap: 0, text: `Blotter Entry Number: ${v.blotterNo || '____________'}` },
  { type: 'para', size: 11, bold: true, gap: 18, text: `Date Recorded: ${longDate(v.recordedDate) || '____________'}` },
  { type: 'heading', text: 'TEXT', size: 11, gap: 14 },
  { type: 'para', size: 11, bold: true, gap: 12, text: forRecord },
]

const bottom = (v, reporteeTitle) => [
  { type: 'signature', name: v.name, title: reporteeTitle, space: 40, width: 240 },
  { type: 'para', size: 11, indent: 36, gap: 18, text: certification(v) },
  { type: 'para', size: 11, gap: 0, text: 'Prepared by:' },
  { type: 'signature', name: v.investigator, title: 'Duty Investigator', space: 34, width: 220 },
]

const common = {
  category: 'Blotter excerpts',
  docType: 'issue_document',
  font: 'sans',
  margin: 64,
  letterhead: false,
  refNo: (v) => v.blotterNo,
}

export const LOSS_PASSPORT = withLocalDefaults({
  ...common,
  id: 'loss-passport',
  name: 'Loss of Passport',
  description: 'Excerpt from Police Blotter for a lost Philippine passport, with the affidavit of loss if there is one.',
  fields: [
    ...ENTRY,
    ...reportee({ citizenship: true }),
    section('Lost passport'),
    text('passportNo', 'Passport no.', { required: true }),
    { key: 'lostDate', label: 'Date lost', type: 'date', required: true },
    text('howLost', 'How it was lost', { required: true, placeholder: 'e.g. while riding a bus on the way home' }),
    text('notary', 'Affidavit of loss notarized by (leave blank if none)', { placeholder: 'e.g. Atty. Juan Dela Cruz' }),
    ...CERTIFICATION,
  ],
  title: (v) => `Loss of Passport – ${v.name}`,
  blocks: (v) => [
    ...top(v, passportRecord(v)),
    { type: 'para', size: 11, indent: 36, gap: 10, text: passportNarrative(v) },
    { type: 'para', size: 11, indent: 36, gap: 0, text: passportClosing(v) },
    ...bottom(v, ['Reportee', v.mobile && `Cp no. ${v.mobile}`].filter(Boolean).join('\n')),
  ],
})

export const LOSS_CELLPHONE = withLocalDefaults({
  ...common,
  id: 'loss-cellphone',
  name: 'Loss of Cellphone',
  description: 'Excerpt from Police Blotter for a lost mobile phone and its SIM card.',
  fields: [
    ...ENTRY,
    ...reportee({ employment: true }),
    section('Lost phone'),
    text('phone', 'Phone brand and model', { required: true, placeholder: 'e.g. Honor X9c' }),
    { key: 'network', label: 'SIM network', type: 'select', options: NETWORKS },
    text('simNo', 'SIM card number (leave blank if none)', { placeholder: 'e.g. 0961 234 5678' }),
    ...CERTIFICATION,
  ],
  title: (v) => `Loss of Cellphone – ${v.name}`,
  blocks: (v) => [
    ...top(v, phoneRecord(v)),
    { type: 'para', size: 11, indent: 36, gap: 0, text: phoneNarrative(v) },
    ...bottom(v, v.mobile ? `Reportee/${v.mobile}` : 'Reportee'),
  ],
})
