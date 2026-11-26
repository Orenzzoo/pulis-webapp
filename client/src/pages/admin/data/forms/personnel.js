// Personnel forms: PRBS Update Form and the Individual Personnel's Integrity Pledge.
import { longDate, section, shortDate, tableBlock, tableField } from './shared.js'

const EMERGENCY = tableField('emergency', 'Person/s to be notified in case of emergency / attorney-in-fact', [
  { key: 'name', label: 'Name', w: 1.3 }, { key: 'address', label: 'Address', w: 2.5 }, { key: 'contact', label: 'Contact number', w: 1.2 },
], 2)

const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })

export const PRBS = {
  id: 'prbs',
  name: 'PRBS Update Form',
  description: 'Updates a pensioner’s record with the PNP Retirement and Benefits Service.',
  category: 'Personnel',
  docType: 'personnel_record',
  font: 'sans',
  margin: 30,
  letterhead: false,
  fields: [
    { key: 'pensioner', label: 'Pensioner type', type: 'select', options: ['Retiree', 'Transferee / survivor'], required: true },
    { key: 'service', label: 'Retiree: PNP or INP', type: 'select', options: ['PNP', 'INP'] },
    { key: 'retirement', label: 'Retiree: type of retirement', type: 'select', options: ['Compulsory', 'Optional', 'TPPD'] },
    text('tppdAilment', 'If TPPD, ailment'),
    { key: 'relationship', label: 'Transferee / survivor: relationship', type: 'select', options: ['Spouse', 'Child', 'Parent', 'Guardian'] },
    text('pwdAilment', 'If child is PWD, ailment'),
    section("Pensioner's information"),
    text('lastName', 'Last name', { required: true }), text('firstName', 'First name', { required: true }),
    text('middleName', 'Middle name'), text('qualifier', 'Qualifier'),
    { key: 'birthDate', label: 'Date of birth', type: 'date' }, text('age', 'Age'), text('contact', 'Contact number'),
    text('street', 'House no. & street'), text('subdivision', 'Subdivision'), text('barangay', 'Barangay'), text('district', 'District'),
    text('municipality', 'Municipality'), text('city', 'City'), text('province', 'Province'), text('region', 'Region'),
    text('religion', 'Religion'), text('citizenship', 'Citizenship'),
    { key: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'] },
    text('height', 'Height (cm)'), text('weight', 'Weight (kg)'), text('blood', 'Blood type'),
    text('eyes', 'Color of eyes'), text('hair', 'Color of hair'), text('features', 'Prominent facial features (mole, birthmark, scars)'),
    section('If retiree'),
    text('badgeNo', 'Badge nr.'), text('rank', 'Rank'), { key: 'entered', label: 'Date entered the service', type: 'date' },
    { key: 'retired', label: 'Date retired', type: 'date' },
    section('If survivor or transferee: principal retiree'),
    text('pLast', 'Last name'), text('pFirst', 'First name'), text('pMiddle', 'Middle name'), text('pQualifier', 'Qualifier'),
    text('pBadge', 'Badge nr.'), text('pRank', 'Rank'), { key: 'pEntered', label: 'Date entered the service', type: 'date' },
    { key: 'pRetired', label: 'Date retired / separated', type: 'date' }, { key: 'pDeath', label: 'Date of death', type: 'date' },
    section('Emergency contacts and signing'), EMERGENCY,
    { key: 'signed', label: 'Date signed', type: 'date', today: true },
  ],
  title: (v) => `PRBS Update Form – ${v.firstName} ${v.lastName}`,
  blocks: (v) => {
    const c = (label, value, w) => ({ label, value, w })
    const g = (rows, minHeight) => ({ type: 'grid', rows, minHeight })
    const retiree = v.pensioner === 'Retiree'
    const survivor = v.pensioner === 'Transferee / survivor'
    return [
      { type: 'header', lines: [['PRBS UPDATE FORM', { bold: true, size: 20 }]], logos: { left: 'pnp' }, logoH: 36, gap: 6 },
      g([[
        {
          label: 'RETIREE', labelSize: 9, w: 1.3,
          options: ['PNP', 'INP', 'Compulsory', 'Optional', 'TPPD'],
          selected: retiree ? [v.service, v.retirement] : [],
          value: retiree && v.retirement === 'TPPD' ? `If TPPD, ailment: ${v.tppdAilment}` : '',
        },
        {
          label: 'TRANSFEREE/SURVIVOR (RELATIONSHIP)', labelSize: 9, w: 1.5,
          options: ['Spouse', 'Child', 'Parent', 'Guardian'],
          selected: survivor ? v.relationship : [],
          value: survivor && v.pwdAilment ? `If PWD, ailment: ${v.pwdAilment}` : '',
        },
        { label: 'Latest 2x2 picture', center: true, w: 0.8, minHeight: 96 },
      ]]),
      { type: 'bar', text: "PENSIONER'S INFORMATION", plain: true },
      g([
        [c('Last name', v.lastName, 2.6), c('First name', v.firstName, 2.6), c('Middle name', v.middleName, 1.8), c('Qualifier', v.qualifier, 1)],
        [c('Date of birth (MM/DD/YYYY)', shortDate(v.birthDate), 1.3), c('Age', v.age, 1), c('Contact number', v.contact, 2.6)],
      ], 24),
      { type: 'bar', text: 'ADDRESS', plain: true },
      g([
        [c('House no. & street', v.street), c('Subdivision', v.subdivision, 1.2), c('Barangay', v.barangay), c('District', v.district, 0.7)],
        [c('Municipality', v.municipality), c('City', v.city, 1.2), c('Province', v.province), c('Region', v.region, 0.7)],
        [c('Religion', v.religion, 1), c('Citizenship', v.citizenship, 1.2), { label: 'Gender', options: ['Male', 'Female'], selected: v.gender, w: 1.7 }],
        [c('Height (cm)', v.height, 0.55), c('Weight (kgs)', v.weight, 0.55), c('Blood type', v.blood, 0.6), c('Color of eyes', v.eyes, 0.6), c('Color of hair', v.hair, 0.7), c('Prominent facial features (mole, birthmark, scars, etc.)', v.features, 1)],
      ], 24),
      { type: 'bar', text: 'IF RETIREE', plain: true },
      g([[c('Badge nr.', v.badgeNo), c('Rank', v.rank, 0.9), c('Date entered the service', longDate(v.entered)), c('Date retired', longDate(v.retired))]], 24),
      { type: 'bar', text: 'IF SURVIVOR OR TRANSFEREE', sub: 'Please indicate below the information about the Principal Retiree', plain: true },
      g([
        [c('Last name', v.pLast, 2.6), c('First name', v.pFirst, 2.6), c('Middle name', v.pMiddle, 1.8), c('Qualifier', v.pQualifier, 1)],
        [c('Badge nr.', v.pBadge, 0.7), c('Rank', v.pRank, 0.7), c('Date entered the service', longDate(v.pEntered), 1.2), c('Date retired/separated', longDate(v.pRetired), 1.4), c('Date of death', longDate(v.pDeath), 1)],
      ], 24),
      { type: 'bar', text: 'Person/s to be notified in case of emergency / Attorney-in-fact', plain: true },
      tableBlock(EMERGENCY, v),
      { type: 'spacer', h: 8 },
      { type: 'para', size: 9.5, indent: 36, text: 'I certify that the information herein are true and correct to the best of my knowledge. I have affixed my signature and/or thumbmark to attest to the truthfulness and correctness; thereby, I may be held liable for prosecution on any misrepresentation hereof.', gap: 4 },
      { type: 'boxes', labelAbove: true, items: [{ label: 'LEFT', w: 62, h: 56 }, { label: 'RIGHT', w: 62, h: 56 }, { label: 'SIGNATURE', w: 230, h: 56 }], indent: 6 },
      { type: 'fields', size: 9.5, labelW: 80, indent: 300, rows: [['Date signed', longDate(v.signed)]] },
      { type: 'bar', text: 'TO BE FILLED OUT BY AUTHORIZED PERSONNEL (Signature over printed name)', plain: true },
      g([[c('PAIS verified by:', ''), c('Reviewed by:', ''), c('Encoded/updated by:', '')]], 34),
    ]
  },
}

const PLEDGES = [
  'To strictly adhere to the established PNP Ethical Doctrine and Code of Professional Conduct and Ethical Standards and conscientiously practice the concepts of honesty, integrity, and professionalism in the delivery of police service;',
  'To display integrity and professionalism in all my dealings throughout my career as a Police Officer living the PNP Core Values: Maka-Diyos, Maka-Bayan, Maka-Tao and Maka-Kalikasan;',
  'To report without delay to appropriate authorities, within and outside the organization, and never tolerate corrupt practices in any form committed by co-workers, subordinates, supervisors, managers, suppliers, or anyone dealing with the PNP;',
  'To always act for the good of everybody and put the interest of the organization above personal interest;',
  'To actively participate in the creation of key measures, control mechanisms and activities to ensure transparency, integrity and ethical practices as part and parcel of our personal balanced scorecards;',
  "To act as custodian and fully utilize all PNP resources under my care only for the accomplishment of the PNP's mission;",
  'To always make positive difference and help promote the good image of the PNP at all times and in all places; and,',
  'To live each day as an exemplar of a responsible, decent, moral and professional Philippine National Police personnel.',
]

export const INTEGRITY_PLEDGE = {
  id: 'integrity-pledge',
  name: "Individual Personnel's Integrity Pledge",
  description: 'Signed pledge to uphold integrity and the PNP Code of Professional Conduct.',
  category: 'Personnel',
  docType: 'personnel_record',
  font: 'sans',
  margin: 58,
  border: true,
  letterhead: false,
  fields: [
    text('rankName', 'Rank and name', { placeholder: 'e.g. PSSg Juan M. Dela Cruz', required: true }),
    text('position', 'Position / designation / unit', { required: true }),
    { key: 'date', label: 'Date', type: 'date', required: true, today: true },
  ],
  title: (v) => `Integrity Pledge – ${v.rankName}`,
  blocks: (v) => [
    {
      type: 'header',
      lines: [['PHILIPPINE NATIONAL POLICE', { bold: true, size: 12 }], ["INDIVIDUAL PERSONNEL'S", { bold: true, size: 15 }], ['INTEGRITY PLEDGE', { bold: true, size: 15 }]],
      logos: { left: 'pnp' },
      logoH: 54,
      gap: 4,
    },
    { type: 'rule', double: true, gap: 16 },
    { type: 'para', size: 10.5, bold: true, text: `I, ${v.rankName.toUpperCase()}, recognize and accept my fundamental responsibility as member of the Philippine National Police, of enforcing laws; preventing and solving crimes; and maintaining public safety and internal security; and be an active part in the proper implementation of the PNP P.A.T.R.O.L. Plan 2030 for the attainment of the PNP's vision to become a highly capable, effective and credible police service.` },
    { type: 'para', size: 10.5, bold: true, text: 'I recognize that the hard work and sacrifices of our predecessors in building a professional police organization is being challenged in this era of perceived lack of integrity tarnishing the good image of the institution, slowly eroding the trust and confidence of the people and communities we have sworn to serve and protect, and interfere with our continuing effort to attain real and lasting transformation.' },
    { type: 'para', size: 10.5, bold: true, text: "Things change when people change. And so today, I hereby commit myself to 'spark an Integrity Revolution' because I know that integrity matters more than ever - to the Almighty; to Me; to my Family; to our organization - the Philippine National Police; to our beloved country - the Philippines; and to the well-being of my fellowmen." },
    { type: 'para', size: 10.5, bold: true, italic: true, text: 'With these I pledge:' },
    ...PLEDGES.map((text, i) => ({ type: 'item', marker: `${i + 1}.`, text, size: 10.5, indent: 6, markerW: 20 })),
    { type: 'para', size: 10.5, bold: true, text: 'So help me God!', gap: 16 },
    { type: 'fillLine', label: '(Rank/Name):', value: v.rankName },
    { type: 'fillLine', label: '(Position/Designation/Unit):', value: v.position },
    { type: 'fillLine', label: '(Date):', value: longDate(v.date) },
  ],
}
