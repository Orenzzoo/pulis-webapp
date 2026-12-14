import { CHIEF_STOP } from '../utils/routes.js'

// The station's official departments (confirmed by the team, 2026-12-04).
export const DEPARTMENTS = [
  'Admin Dept',
  'PCR Dept',
  'Logistics Dept',
  'Police Clearance Dept',
  'TOC Dept',
  'Inves Dept',
  'HRAU Dept',
  'WCPD Dept',
  'Operations Dept',
]

// The Chief of Police's office: not a department, but it chats with every department and can be
// the last stop on a document's path. One name everywhere, defined with the path rules.
export const CHIEF_OFFICE = CHIEF_STOP

// Stable array of every party that can participate in chat.
export const CHAT_PARTIES = [...DEPARTMENTS, CHIEF_OFFICE]

export const DOC_TYPES = [
  { id: 'memorandum', label: 'Memorandum' },
  { id: 'directive', label: 'Directive' },
  { id: 'special_order', label: 'Special Order' },
  { id: 'personnel_record', label: 'Personnel Record' },
  { id: 'report', label: 'Report' },
  { id: 'issue_document', label: 'Issue Document' },
]
