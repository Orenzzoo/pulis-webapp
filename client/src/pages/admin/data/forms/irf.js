// Incident Record Form (IRF): the PNP blotter form. Laid out as boxed rows like the
// paper form: Item A reporting person, B suspect, C victim, D narrative.
import { STATION, dateTime, section, shortDate } from './shared.js'

const SEX = ['Male', 'Female']
const CIVIL = ['Single', 'Married', 'Widowed', 'Separated', 'Annulled']

// The name, birth and address fields Items A, B and C all share, keyed by prefix (a, b, c).
function personFields(p) {
  const f = (key, label, extra) => ({ key: `${p}${key}`, label, type: 'text', ...extra })
  return [
    f('Family', 'Family name'), f('First', 'First name'), f('Middle', 'Middle name'),
    f('Qualifier', 'Qualifier', { placeholder: 'e.g. Jr.' }), f('Nickname', 'Nickname'),
    f('Citizenship', 'Citizenship'),
    f('Sex', 'Sex / gender', { type: 'select', options: SEX }),
    f('Civil', 'Civil status', { type: 'select', options: CIVIL }),
    f('Dob', 'Date of birth', { type: 'date' }), f('Age', 'Age'), f('Pob', 'Place of birth'),
    f('HomePhone', 'Home phone'), f('Mobile', 'Mobile phone'),
    f('Street', 'Current address (house no. / street)'), f('Village', 'Village / sitio'),
    f('Barangay', 'Barangay'), f('Town', 'Town / city'), f('Province', 'Province'),
    f('OtherAddress', 'Other address (if any)', { placeholder: 'House no., street, barangay, town, province' }),
    f('Education', 'Highest educational attainment'), f('Occupation', 'Occupation'),
  ]
}

function personRows(v, p) {
  const c = (label, key, w) => ({ label, value: v[`${p}${key}`], w })
  return [
    [c('Family name', 'Family', 3), c('First name', 'First', 3), c('Middle name', 'Middle', 2), c('Qualifier', 'Qualifier', 1.3), c('Nickname', 'Nickname', 1.7)],
    [
      c('Citizenship', 'Citizenship', 1.4), c('Sex/gender', 'Sex', 1), c('Civil status', 'Civil', 1.1),
      { label: 'Date of birth (MM/DD/YY)', value: shortDate(v[`${p}Dob`]), w: 1.7 },
      c('Age', 'Age', 0.6), c('Place of birth', 'Pob', 2.2), c('Home phone', 'HomePhone', 1.5), c('Mobile phone', 'Mobile', 1.7),
    ],
    [c('Current address (house number/street)', 'Street', 3.4), c('Village/sitio', 'Village', 2.4), c('Barangay', 'Barangay', 1.7), c('Town/city', 'Town', 1.5), c('Province', 'Province', 1.6)],
    [c('Other address', 'OtherAddress', 1)],
  ]
}

export const IRF = {
  id: 'irf',
  name: 'Incident Record Form (IRF)',
  description: 'Blotter entry form: reporting person, suspect, victim and narrative of the incident.',
  category: 'Reports',
  docType: 'report',
  font: 'sans',
  margin: 34,
  letterhead: false,
  fields: [
    { key: 'irfNo', label: 'IRF entry number', type: 'text' },
    { key: 'incidentType', label: 'Type of incident', type: 'text', required: true },
    { key: 'copyFor', label: 'Copy for', type: 'text' },
    { key: 'reportedAt', label: 'Date and time reported', type: 'datetime-local', required: true },
    { key: 'incidentAt', label: 'Date and time of incident', type: 'datetime-local', required: true },
    { key: 'place', label: 'Place of incident', type: 'text', required: true },
    section('Item A – Reporting person'),
    ...personFields('a'),
    { key: 'aIdCard', label: 'ID card presented', type: 'text' },
    { key: 'aEmail', label: 'Email address', type: 'text' },
    section('Item B – Suspect'),
    ...personFields('b'),
    { key: 'bWork', label: 'Work address', type: 'text' },
    { key: 'bRelation', label: 'Relation to victim', type: 'text' },
    { key: 'bEmail', label: 'Email address', type: 'text' },
    { key: 'bRank', label: 'If AFP/PNP personnel: rank', type: 'text' },
    { key: 'bUnit', label: 'Unit assignment', type: 'text' },
    { key: 'bGroup', label: 'Group affiliation', type: 'text' },
    { key: 'bRecord', label: 'With previous criminal record?', type: 'select', options: ['Yes', 'No'] },
    { key: 'bRecordStatus', label: 'Status of previous case', type: 'text' },
    { key: 'bHeight', label: 'Height', type: 'text' },
    { key: 'bWeight', label: 'Weight', type: 'text' },
    { key: 'bBuilt', label: 'Built', type: 'text' },
    { key: 'bEyeColor', label: 'Color of eyes', type: 'text' },
    { key: 'bEyeDesc', label: 'Description of eyes', type: 'text' },
    { key: 'bHairColor', label: 'Color of hair', type: 'text' },
    { key: 'bHairDesc', label: 'Description of hair', type: 'text' },
    { key: 'bInfluence', label: 'Under the influence?', type: 'select', options: ['No', 'Drugs', 'Liquor', 'Others'] },
    section('For children in conflict with the law'),
    { key: 'guardian', label: 'Name of guardian', type: 'text' },
    { key: 'guardianAddress', label: 'Guardian address', type: 'text' },
    { key: 'guardianHome', label: 'Home phone', type: 'text' },
    { key: 'guardianMobile', label: 'Mobile phone', type: 'text' },
    section('Item C – Victim'),
    ...personFields('c'),
    { key: 'cWork', label: 'Work address', type: 'text' },
    { key: 'cEmail', label: 'Email address', type: 'text' },
    section('Item D – Narrative of incident'),
    { key: 'narrative', label: 'Narrative (who, what, when, where, why and how)', type: 'textarea', rows: 8, required: true },
    { key: 'dutyOfficer', label: 'Administering officer (duty officer)', type: 'text' },
    { key: 'investigator', label: 'Rank, name and designation of investigator / assisting officer', type: 'text' },
    { key: 'deskOfficer', label: 'Rank and name of desk officer', type: 'text' },
    { key: 'blotterNo', label: 'Blotter entry no.', type: 'text' },
    section('Station contact details'),
    { key: 'station', label: 'Name of police station', type: 'text', default: STATION },
    { key: 'telephone', label: 'Telephone', type: 'text' },
    { key: 'caseInvestigator', label: 'Investigator-on-case', type: 'text' },
    { key: 'caseInvestigatorMobile', label: 'Investigator mobile', type: 'text' },
    { key: 'chief', label: 'Name of chief / head of office', type: 'text' },
    { key: 'chiefMobile', label: 'Chief mobile', type: 'text' },
  ],
  title: (v) => `Incident Record Form – ${v.incidentType}`,
  refNo: (v) => v.irfNo,
  blocks: (v) => {
    const reporter = [v.aFirst, v.aMiddle, v.aFamily, v.aQualifier].filter(Boolean).join(' ')
    return [
      {
        type: 'header',
        lines: [['Philippine National Police', { size: 13 }], ['INCIDENT RECORD FORM', { bold: true, size: 20 }]],
        logos: { left: 'pnp' },
        logoH: 44,
        gap: 6,
      },
      {
        type: 'grid',
        minHeight: 23,
        rows: [
          [{ label: 'IRF entry number', value: v.irfNo }, { label: 'Type of incident', value: v.incidentType }, { label: 'Copy for', value: v.copyFor }],
          [{
            label: "INSTRUCTIONS: Refer to PNP SOP on 'Recording of Incidents in the Police Blotter' in filling up this form. This Incident Record Form (IRF) may be reproduced, photocopied, and/or downloaded from the DIDM website, www.didm.pnp.gov.ph.",
            fill: true,
          }],
          [{ label: 'Date and time reported', value: dateTime(v.reportedAt) }, { label: 'Date and time of incident', value: dateTime(v.incidentAt) }, { label: 'Place of incident', value: v.place }],
        ],
      },
      { type: 'bar', text: 'ITEM "A" - REPORTING PERSON', size: 11 },
      {
        type: 'grid',
        minHeight: 23,
        rows: [
          ...personRows(v, 'a'),
          [
            { label: 'Highest educational attainment', value: v.aEducation, w: 3 }, { label: 'Occupation', value: v.aOccupation, w: 2.5 },
            { label: 'ID card presented', value: v.aIdCard, w: 1.7 }, { label: 'Email address (if any)', value: v.aEmail, w: 2.8 },
          ],
        ],
      },
      { type: 'bar', text: 'ITEM "B" - SUSPECT\'S DATA', size: 11 },
      {
        type: 'grid',
        minHeight: 23,
        rows: [
          ...personRows(v, 'b'),
          [
            { label: 'Highest educational attainment', value: v.bEducation, w: 2.5 }, { label: 'Occupation', value: v.bOccupation, w: 1.8 },
            { label: 'Work address', value: v.bWork, w: 2 }, { label: 'Relation to victim', value: v.bRelation, w: 1.3 }, { label: 'Email address (if any)', value: v.bEmail, w: 1.8 },
          ],
          [
            { label: 'If AFP/PNP personnel: rank', value: v.bRank, w: 1.5 }, { label: 'Unit assignment', value: v.bUnit, w: 1.3 },
            { label: 'Group affiliation', value: v.bGroup, w: 1.4 },
            { label: 'With previous criminal record? (If yes, specify)', options: ['Yes', 'No'], selected: v.bRecord, w: 1.8 },
            { label: 'Status of previous case', value: v.bRecordStatus, w: 2 },
          ],
          [
            { label: 'Height', value: v.bHeight, w: 0.8 }, { label: 'Weight', value: v.bWeight, w: 0.8 }, { label: 'Built', value: v.bBuilt, w: 0.9 },
            { label: 'Color of eyes', value: v.bEyeColor, w: 1 }, { label: 'Description of eyes', value: v.bEyeDesc, w: 1.2 },
            { label: 'Color of hair', value: v.bHairColor, w: 1 }, { label: 'Description of hair', value: v.bHairDesc, w: 1.2 },
            { label: 'Under the influence?', options: ['No', 'Drugs', 'Liquor', 'Others'], selected: v.bInfluence, w: 2 },
          ],
        ],
      },
      { type: 'bar', text: 'FOR CHILDREN IN CONFLICT WITH THE LAW', size: 11 },
      {
        type: 'grid',
        minHeight: 26,
        rows: [[
          { label: 'Name of guardian', value: v.guardian, w: 3 }, { label: 'Guardian address', value: v.guardianAddress, w: 3 },
          { label: 'Home phone', value: v.guardianHome, w: 1.5 }, { label: 'Mobile phone', value: v.guardianMobile, w: 2.2 },
        ]],
      },
      { type: 'bar', text: 'ITEM "C" - VICTIM\'S DATA', size: 11 },
      {
        type: 'grid',
        minHeight: 23,
        rows: [
          ...personRows(v, 'c'),
          [
            { label: 'Highest educational attainment', value: v.cEducation, w: 3 }, { label: 'Occupation', value: v.cOccupation, w: 2.5 },
            { label: 'Work address', value: v.cWork, w: 2.5 }, { label: 'Email address (if any)', value: v.cEmail, w: 2 },
          ],
        ],
      },
      { type: 'pagebreak' },
      { type: 'bar', text: 'ITEM "D" - NARRATIVE OF INCIDENT', size: 11 },
      {
        type: 'grid',
        rows: [[
          { label: 'Type of incident', value: v.incidentType, w: 1 }, { label: 'Date/time of incident', value: dateTime(v.incidentAt), w: 0.9 },
          { label: 'Place of incident', value: v.place, w: 2 },
        ]],
      },
      {
        type: 'textbox',
        label: 'Enter in detail the narrative of the incident or event, answering the who, what, when, where, why and how of reporting.',
        text: v.narrative,
        minHeight: 330,
        caption: '(Details of this narrative shall be the basis in the entry of record in the police blotter)',
      },
      {
        type: 'grid',
        minHeight: 40,
        rows: [
          [
            { label: 'I hereby certify to the correctness of the foregoing to the best of my knowledge and belief.', fill: true, center: true, labelSize: 8, w: 1 },
            { label: 'Name of reporting person', value: reporter, w: 1 }, { label: 'Signature of reporting person', w: 1.4 },
          ],
          [
            { label: 'Subscribed and sworn to before me', fill: true, center: true, labelSize: 8, w: 1 },
            { label: 'Name of administering officer (duty officer)', value: v.dutyOfficer, w: 1 },
            { label: 'Signature of administering officer (duty officer)', w: 1.4 },
          ],
          [
            { label: 'Rank, name and designation of police officer (whether he/she is the duty investigator, investigator on case or the assisting police officer)', value: v.investigator, w: 2 },
            { label: 'Signature of duty investigator/investigator on case/assisting police officer', w: 1.4 },
          ],
          [
            { label: 'Incident recorded in the blotter by:', fill: true, center: true, labelSize: 8, w: 1 },
            { label: 'Rank/name of desk officer', value: v.deskOfficer, w: 1 }, { label: 'Signature of desk officer', w: 0.9 },
            { label: 'Blotter entry nr.', value: v.blotterNo, w: 0.5 },
          ],
        ],
      },
      { type: 'spacer', h: 14 },
      { type: 'heading', text: 'REMINDER TO REPORTING PERSON', size: 10, underline: true, gap: 8 },
      {
        type: 'para',
        size: 9,
        text: 'Keep the copy of this Incident Record Form (IRF). An update of the progress of the investigation of the crime or incident that you reported will be given to you upon presentation of this IRF. For your reference, the data below is the contact details of this police station.',
      },
      {
        type: 'grid',
        minHeight: 22,
        rows: [
          [{ label: 'Name of police station', fill: true, w: 1 }, { value: v.station, w: 2.6 }, { label: 'Telephone', fill: true, w: 0.9 }, { value: v.telephone, w: 1.8 }],
          [{ label: 'Investigator-on-case', fill: true, w: 1 }, { value: v.caseInvestigator, w: 2.6 }, { label: 'Mobile phone', fill: true, w: 0.9 }, { value: v.caseInvestigatorMobile, w: 1.8 }],
          [{ label: 'Name of chief/head of office', fill: true, w: 1 }, { value: v.chief, w: 2.6 }, { label: 'Mobile phone', fill: true, w: 0.9 }, { value: v.chiefMobile, w: 1.8 }],
        ],
      },
    ]
  },
}
