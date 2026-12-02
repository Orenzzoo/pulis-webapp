// Case reports. The memo-style ones (incident, progress, final, investigation, after operation)
// follow the sample formats the admin office gave us: FOR / FROM / SUBJECT / DATE, numbered
// or Roman-numeral paragraphs, the signing officer, copy furnished, and the deadline note.
import { longDate, paragraphs } from './shared.js'

const memoHead = (v, subject) => [
  { type: 'heading', text: 'MEMORANDUM', align: 'left', size: 12.5, gap: 16 },
  {
    type: 'fields',
    colon: true,
    indent: 24,
    labelW: 80,
    size: 11.5,
    rowGap: 8,
    rows: [
      ['FOR', v.for],
      ...(v.thru ? [['THRU', v.thru]] : []),
      ['FROM', v.from],
      ['SUBJECT', subject, { bold: true }],
      ['DATE', longDate(v.date)],
    ],
  },
  { type: 'rule', double: true },
]

const memoFoot = (v, note) => [
  { type: 'signature', name: v.signatory, title: v.signatoryRank, line: false, width: 200, space: 40 },
  ...(v.advance ? [{ type: 'para', text: `Advance copy: ${v.advance}`, size: 11, gap: 4 }] : []),
  ...(v.copyFurnished ? [{ type: 'para', text: `Copy furnished: ${v.copyFurnished}`, size: 11 }] : []),
  ...(note ? [{ type: 'note', text: note, space: 18 }] : []),
]

const headFields = [
  { key: 'for', label: 'For', type: 'text', placeholder: 'e.g. Director, CIDG (Attn: C, IND)', required: true },
  { key: 'thru', label: 'Thru', type: 'text' },
  { key: 'from', label: 'From', type: 'text', placeholder: 'e.g. Chief of Police, SJDM CPS', required: true },
  { key: 'date', label: 'Date', type: 'date', required: true, today: true },
]

const footFields = (signer) => [
  { key: 'signatory', label: `${signer} (complete name)`, type: 'text', placeholder: 'e.g. Juan M. Dela Cruz', required: true },
  { key: 'signatoryRank', label: 'Rank', type: 'text', placeholder: 'e.g. Police Lieutenant Colonel', required: true },
  { key: 'copyFurnished', label: 'Copy furnished', type: 'text', placeholder: 'e.g. OMD, ID' },
]

// Numbered-paragraph reports. Each part becomes "n. <text>"; `fixed` parts print as written.
function numberedReport({ id, name, description, subject, parts, note, advance = true }) {
  return {
    id,
    name,
    description,
    category: 'Reports',
    docType: 'report',
    font: 'sans',
    fields: [
      ...headFields,
      ...parts.filter((p) => p.key).map((p) => ({ type: 'textarea', rows: 3, required: true, ...p })),
      ...footFields('Signing officer'),
      ...(advance ? [{ key: 'advance', label: 'Advance copy', type: 'text', placeholder: 'e.g. ODIR' }] : []),
    ],
    title: (v) => `${subject} – ${longDate(v.date)}`,
    blocks: (v) => [
      ...memoHead(v, subject),
      ...parts
        .map((p) => (p.fixed ? p.fixed : v[p.key] && `${p.prefix ?? ''}${v[p.key]}`))
        .filter(Boolean)
        .map((text, i) => ({ type: 'item', marker: `${i + 1}.`, text, gap: 10 })),
      ...memoFoot(v, note),
    ],
  }
}

// Roman-numeral outline reports. With `numbered`, paragraphs run 1, 2, 3... across sections.
function outlineReport({ id, name, description, subject, sections, note, signer, numbered, extraFields = [] }) {
  return {
    id,
    name,
    description,
    category: 'Reports',
    docType: 'report',
    font: 'sans',
    fields: [
      ...headFields,
      ...extraFields,
      ...sections.flatMap((s) => (s.parts ?? [s]).map((p) => ({ type: 'textarea', rows: 3, ...p }))),
      ...footFields(signer),
    ],
    title: (v) => `${subject(v)} – ${longDate(v.date)}`,
    blocks: (v) => {
      let n = 0
      const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
      const body = sections.flatMap((s, i) => {
        const head = { type: 'item', marker: roman[i], title: s.title, gap: 4, markerW: 40 }
        if (s.parts) {
          return [
            head,
            ...s.parts.flatMap((p) => [
              { type: 'item', marker: p.marker, title: p.title, titleBold: false, indent: 40, markerW: 18, gap: 2 },
              ...paragraphs(v[p.key]).map((t) => ({ type: 'item', marker: '', text: t, indent: 40, markerW: 18 })),
            ]),
          ]
        }
        const paras = paragraphs(v[s.key])
        return [
          head,
          ...paras.map((t) => (numbered
            ? { type: 'item', marker: `${(n += 1)}.`, text: t, indent: 40 }
            : { type: 'item', marker: '', text: t, indent: 40, markerW: 0 })),
        ]
      })
      return [...memoHead(v, subject(v)), ...body, ...memoFoot(v, note)]
    },
  }
}

const OCCURRENCE = { key: 'occurrence', label: 'Date, time and place of occurrence', rows: 2 }

export const REPORT_TEMPLATES = [
  numberedReport({
    id: 'incident-report',
    name: 'Incident Report',
    description: 'First memo on an incident, sent to higher office within 12 hours.',
    subject: 'Incident Report',
    parts: [
      OCCURRENCE,
      { key: 'facts', label: 'Brief facts of the case' },
      { key: 'otherFacts', label: 'Other facts', required: false },
      { key: 'actions', label: 'Requested or recommended actions from headquarters', required: false },
      { fixed: 'Progress report will follow.' },
    ],
    note: '(Note: This report must be submitted within 12 hours)',
  }),
  numberedReport({
    id: 'progress-report',
    name: 'Progress Report',
    description: 'Update on a reported incident, due 24 to 36 hours after the incident report.',
    subject: 'Progress Report',
    parts: [
      { key: 'reference', label: 'Reference (previous related memos)', rows: 2, prefix: 'Reference: ' },
      OCCURRENCE,
      { key: 'brief', label: 'Brief of the case' },
      { key: 'actions', label: 'Requested or recommended actions from headquarters', required: false },
      { key: 'disposition', label: 'Disposition / action taken' },
      { fixed: 'Final report will follow.' },
    ],
    note: '(Note: This report must be submitted within 24 to 36 hours)',
  }),
  numberedReport({
    id: 'final-report',
    name: 'Final Report',
    description: 'Closing memo once the case is solved, or 90 days on with no new development.',
    subject: 'Final Report',
    advance: false,
    parts: [
      { key: 'reference', label: 'Reference (previous related memos)', rows: 2, prefix: 'Reference: ' },
      OCCURRENCE,
      { key: 'background', label: 'Background / brief of the case' },
      { key: 'sequence', label: 'Sequence of events', rows: 4 },
      { key: 'summary', label: 'Summary of action' },
      { key: 'recommendation', label: 'Recommendation / conclusion' },
      { key: 'findings', label: 'Disposition / findings' },
      { fixed: 'For your information.' },
    ],
    note: '(Note: This report must be submitted when the case is solved and/or after 90 days from date of occurrence and there seems no more substantial development)',
  }),
  outlineReport({
    id: 'investigation-report',
    name: 'Investigation Report',
    description: 'Authority, matters investigated, facts, findings, conclusion and recommendation.',
    subject: (v) => `Investigation Report on ${v.case}`,
    numbered: true,
    signer: 'Signing officer',
    extraFields: [{ key: 'case', label: 'Investigation report on', type: 'text', placeholder: 'Case or subject', required: true }],
    sections: [
      { key: 'authority', title: 'AUTHORITY', label: 'Authority', required: true, placeholder: 'e.g. Memo from that Office dated ___ re-investigation report on the above subject.\n\nInherent' },
      { key: 'matters', title: 'MATTERS TO BE INVESTIGATED', label: 'Matters to be investigated', required: true },
      { key: 'facts', title: 'FACTS OF THE CASE', label: 'Facts of the case (date, time, place and events)', required: true, rows: 4 },
      { key: 'findings', title: 'INVESTIGATION/FINDINGS', label: 'Investigation / findings', required: true, rows: 4 },
      { key: 'conclusion', title: 'CONCLUSION', label: 'Conclusion', required: true },
      { key: 'recommendation', title: 'RECOMMENDATION/DISPOSITION', label: 'Recommendation / disposition', required: true },
    ],
  }),
  outlineReport({
    id: 'after-operation-report',
    name: 'After Operation Report',
    description: 'Account of an operation: mission, area, elements, events and assessment.',
    subject: () => 'After Operation Report',
    signer: 'Chief of office',
    sections: [
      { key: 'authority', title: 'Authority', label: 'Authority', required: true, rows: 2 },
      { key: 'mission', title: 'Mission', label: 'Mission', required: true, rows: 2 },
      { key: 'period', title: 'Period Covered', label: 'Period covered', required: true, rows: 1 },
      { key: 'area', title: 'Area of Operation', label: 'Area of operation', required: true, rows: 2 },
      { key: 'elements', title: 'Participating Elements', label: 'Participating elements', required: true, rows: 2 },
      {
        title: 'Chronological Events',
        parts: [
          { key: 'background', marker: 'a.', title: 'Background', label: 'Chronological events: background', required: true },
          { key: 'intel', marker: 'b.', title: 'Intelligence Build-up', label: 'Chronological events: intelligence build-up' },
          { key: 'narrative', marker: 'c.', title: 'Narrative account of operational activities', label: 'Chronological events: narrative of operational activities', required: true, rows: 5 },
        ],
      },
      { key: 'comments', title: 'Comments', label: 'Comments' },
      { key: 'assessment', title: 'Assessment', label: 'Assessment', required: true },
    ],
    note: '(Note: This report must be submitted after 15 days)',
  }),
  {
    id: 'crime-report',
    name: 'Crime Report',
    description: 'Case details, parties, evidence and facts. Goes with the first progress report.',
    category: 'Reports',
    docType: 'report',
    font: 'sans',
    fields: [
      { key: 'nature', label: 'Nature of case', type: 'text', required: true },
      { key: 'complainant', label: 'Complainant / victim (names, personal circumstances)', type: 'textarea', rows: 2, required: true, placeholder: 'In rape cases, enclose the medical finding.' },
      { key: 'occurrence', label: 'Date, time and place of occurrence', type: 'text', required: true },
      { key: 'suspects', label: 'Suspects (names, personal circumstances, address, physical description if at large)', type: 'textarea', rows: 3 },
      { key: 'evidence', label: 'Evidence', type: 'textarea', rows: 2 },
      { key: 'witnesses', label: 'Witnesses (names and address)', type: 'textarea', rows: 2 },
      { key: 'facts', label: 'Facts of the case', type: 'textarea', rows: 6, required: true },
      { key: 'officer', label: 'Officer-on-case (name)', type: 'text', required: true },
      { key: 'officerRank', label: 'Officer-on-case rank', type: 'text', placeholder: 'e.g. PSSg', required: true },
      { key: 'officerDesignation', label: 'Officer-on-case designation', type: 'text' },
      { key: 'chief', label: 'Noted by: chief of group / unit', type: 'text' },
      { key: 'chiefRank', label: 'Chief rank', type: 'text' },
      { key: 'chiefDesignation', label: 'Chief designation', type: 'text' },
    ],
    title: (v) => `Crime Report – ${v.nature}`,
    blocks: (v) => [
      { type: 'heading', text: 'CRIME REPORT', align: 'left', size: 12.5 },
      {
        type: 'fields',
        labelW: 160,
        size: 11,
        rows: [
          ['NATURE OF CASE', v.nature],
          ['COMPLAINANT/VICTIM', v.complainant],
          ['DATE/TIME/PLACE OF OCCURRENCE', v.occurrence],
          ['SUSPECTS', v.suspects || '—'],
          ['EVIDENCE', v.evidence || '—'],
          ['WITNESSES', v.witnesses || '—'],
        ],
      },
      { type: 'rule' },
      { type: 'label', text: 'Facts of the case' },
      ...paragraphs(v.facts).map((text) => ({ type: 'para', text, size: 11 })),
      { type: 'signature', name: v.officer, title: `Name of officer-on-case\n${v.officerRank} PNP${v.officerDesignation ? `\n${v.officerDesignation}` : ''}` },
      { type: 'para', text: 'NOTED AND FORWARDED:', size: 11, gap: 0 },
      { type: 'signature', align: 'left', name: v.chief, title: `Chief of group/unit${v.chiefRank ? `\n${v.chiefRank} PNP` : ''}${v.chiefDesignation ? `\n${v.chiefDesignation}` : ''}` },
      { type: 'note', text: '(This report must be submitted together with 1st Progress Report within 24 to 36 hours to C, IND)' },
    ],
  },
  {
    id: 'spot',
    name: 'Spot Report',
    description: 'First report of an incident: what, where, when, who, and the action taken.',
    category: 'Reports',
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
      ...paragraphs(v.narrative).map((text) => ({ type: 'para', text })),
      { type: 'label', text: 'Action taken' },
      { type: 'para', text: v.action || '—' },
      { type: 'signature', name: v.reporter, title: 'Reporting officer' },
    ],
  },
]
