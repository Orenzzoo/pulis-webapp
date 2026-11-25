// Sworn Statement of Assets, Liabilities and Net Worth (CSC form, revised January 2015).
// Subtotals, total assets, total liabilities and net worth are computed from the tables.
import { amount, filledRows, longDate, peso, section, tableBlock, tableField } from './shared.js'

const col = (key, label, w = 1) => ({ key, label, w })

const T = {
  children: tableField('children', 'Unmarried children below 18 living in the household', [col('name', 'Name', 2.4), col('dob', 'Date of birth', 1.2), col('age', 'Age', 0.6)], 3),
  real: tableField('real', 'Assets: real properties', [
    col('description', 'Description (e.g. lot, house and lot, condominium and improvements)', 1.3),
    col('kind', 'Kind (e.g. residential, commercial, industrial, agricultural and mixed use)', 1.3),
    col('location', 'Exact location', 1.4), col('assessed', 'Assessed value', 1), col('market', 'Current fair market value', 1.1),
    col('year', 'Acquisition year', 0.7), col('mode', 'Acquisition mode', 0.8), col('cost', 'Acquisition cost', 1),
  ], 3),
  personal: tableField('personal', 'Assets: personal properties', [col('description', 'Description', 3), col('year', 'Year acquired', 1.3), col('cost', 'Acquisition cost / amount', 1.2)], 4),
  liabilities: tableField('liabilities', 'Liabilities', [col('nature', 'Nature', 2), col('creditor', 'Name of creditors', 2), col('balance', 'Outstanding balance', 1.2)], 3),
  business: tableField('business', 'Business interests and financial connections', [
    col('entity', 'Name of entity / business enterprise'), col('address', 'Business address'),
    col('nature', 'Nature of business interest &/or financial connection'), col('date', 'Date of acquisition of interest or connection'),
  ], 2),
  relatives: tableField('relatives', 'Relatives in the government service', [col('name', 'Name of relative'), col('relationship', 'Relationship', 0.8), col('position', 'Position', 0.8), col('agency', 'Name of agency / office and address', 1.6)], 2),
}

const sum = (rows, key) => (rows ?? []).reduce((s, r) => s + amount(r[key]), 0)

// "Subtotal: ₱1,000.00" lined up under the last column.
const total = (label, value) => ({ type: 'fields', size: 9.5, labelW: 380, rows: [[label, value, { bold: true }]] })

const t = (k) => T[k]
const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })

export const SALN = {
  id: 'saln',
  name: 'Statement of Assets, Liabilities and Net Worth (SALN)',
  description: 'Sworn yearly statement of assets, debts, business interests and relatives in government.',
  category: 'Personnel',
  docType: 'personnel_record',
  font: 'serif',
  margin: 44,
  letterhead: false,
  fields: [
    { key: 'asOf', label: 'As of', type: 'date', required: true },
    { key: 'filing', label: 'Filing', type: 'select', options: ['Joint Filing', 'Separate Filing', 'Not Applicable'] },
    section('Declarant'),
    text('lastName', 'Family name', { required: true }), text('firstName', 'First name', { required: true }), text('mi', 'M.I.'),
    text('address', 'Address'), text('position', 'Position', { required: true }), text('agency', 'Agency / office', { required: true }),
    text('officeAddress', 'Office address'),
    section('Spouse'),
    text('spouseLast', 'Family name'), text('spouseFirst', 'First name'), text('spouseMi', 'M.I.'),
    text('spousePosition', 'Position'), text('spouseAgency', 'Agency / office'), text('spouseOfficeAddress', 'Office address'),
    section('Children, assets and liabilities'), t('children'), t('real'), t('personal'), t('liabilities'),
    section('Business interests and relatives in government'), t('business'), t('relatives'),
    section('Signing'),
    { key: 'dateSigned', label: 'Date', type: 'date', today: true },
    text('idType', 'Declarant: government issued ID'), text('idNo', 'ID no.'), { key: 'idDate', label: 'Date issued', type: 'date' },
    text('spouseIdType', 'Spouse: government issued ID'), text('spouseIdNo', 'Spouse ID no.'), { key: 'spouseIdDate', label: 'Spouse ID date issued', type: 'date' },
  ],
  title: (v) => `SALN as of ${longDate(v.asOf)} – ${[v.firstName, v.lastName].join(' ')}`,
  blocks: (v) => {
    const realTotal = sum(v.real, 'cost')
    const personalTotal = sum(v.personal, 'cost')
    const assets = realTotal + personalTotal
    const liabilities = sum(v.liabilities, 'balance')
    const name = (last, first, mi) => `${last}, ${first}${mi ? ` ${mi}` : ''}`
    const sign = (title, id, no, date) => ({
      title,
      lines: [`Government issued ID: ${id || ''}`, `ID no.: ${no || ''}`, `Date issued: ${longDate(date)}`],
    })
    return [
      { type: 'para', size: 7.5, align: 'right', text: 'Revised as of January 2015', gap: -2 },
      { type: 'para', size: 7.5, align: 'right', text: 'Per CSC Resolution No. 1500088', gap: -2 },
      { type: 'para', size: 7.5, align: 'right', text: 'Promulgated on January 23, 2015', gap: 6 },
      { type: 'heading', text: 'SWORN STATEMENT OF ASSETS, LIABILITIES AND NET WORTH', size: 13, gap: 6 },
      { type: 'heading', text: `As of ${longDate(v.asOf).toUpperCase()}`, size: 11, gap: 4 },
      { type: 'para', size: 8, align: 'center', text: '(Required by R.A. 6713)', gap: 6 },
      { type: 'para', size: 8, align: 'center', italic: true, text: 'Note: Husband and wife who are both public officials and employees may file the required statements jointly or separately.', gap: 2 },
      { type: 'checks', options: ['Joint Filing', 'Separate Filing', 'Not Applicable'], selected: v.filing, indent: 140 },
      {
        type: 'fields', size: 9.5, labelW: 110, rowGap: 0, space: 6,
        rows: [
          ['DECLARANT', name(v.lastName, v.firstName, v.mi)], ['ADDRESS', v.address || ''],
          ['POSITION', v.position], ['AGENCY/OFFICE', v.agency], ['OFFICE ADDRESS', v.officeAddress || ''],
          ['SPOUSE', v.spouseLast ? name(v.spouseLast, v.spouseFirst, v.spouseMi) : 'N/A'],
          ['POSITION', v.spousePosition || 'N/A'], ['AGENCY/OFFICE', v.spouseAgency || 'N/A'], ['OFFICE ADDRESS', v.spouseOfficeAddress || 'N/A'],
        ],
      },
      { type: 'rule', double: true, gap: 8 },
      { type: 'heading', text: "UNMARRIED CHILDREN BELOW EIGHTEEN (18) YEARS OF AGE LIVING IN DECLARANT'S HOUSEHOLD", size: 9.5, gap: 8 },
      tableBlock(T.children, v),
      { type: 'spacer', h: 14 },
      { type: 'heading', text: 'ASSETS, LIABILITIES AND NETWORTH', size: 10.5, underline: true, gap: 4 },
      { type: 'para', size: 8.5, italic: true, align: 'center', text: "(Including those of the spouse and unmarried children below eighteen (18) years of age living in declarant's household)", gap: 8 },
      { type: 'para', size: 10, bold: true, text: '1. ASSETS', gap: 2 },
      { type: 'para', size: 10, bold: true, text: 'a. Real Properties*', gap: 2 },
      tableBlock(T.real, v),
      total('Subtotal', peso(realTotal)),
      { type: 'para', size: 10, bold: true, text: 'b. Personal Properties*', gap: 2 },
      tableBlock(T.personal, v),
      total('Subtotal', peso(personalTotal)),
      total('TOTAL ASSETS (a+b)', peso(assets)),
      { type: 'para', size: 8.5, italic: true, text: '* Additional sheet/s may be used, if necessary.' },
      { type: 'para', size: 10, bold: true, text: '2. LIABILITIES*', gap: 2 },
      tableBlock(T.liabilities, v),
      total('TOTAL LIABILITIES', peso(liabilities)),
      total('NET WORTH: Total assets less total liabilities', peso(assets - liabilities)),
      { type: 'para', size: 8.5, italic: true, text: '* Additional sheet/s may be used, if necessary.', gap: 12 },
      { type: 'heading', text: 'BUSINESS INTERESTS AND FINANCIAL CONNECTIONS', size: 10, underline: true, gap: 4 },
      { type: 'para', size: 8, italic: true, align: 'center', text: "(of Declarant / Declarant's spouse / Unmarried Children Below Eighteen (18) years of Age Living in Declarant's Household)", gap: 2 },
      { type: 'checks', options: ['I/We do not have any business interest or financial connection.'], selected: filledRows(v.business).length ? [] : 'I/We do not have any business interest or financial connection.', indent: 110 },
      tableBlock(T.business, v),
      { type: 'spacer', h: 14 },
      { type: 'heading', text: 'RELATIVES IN THE GOVERNMENT SERVICE', size: 10, underline: true, gap: 4 },
      { type: 'para', size: 8, italic: true, align: 'center', text: '(Within the Fourth Degree of Consanguinity or Affinity. Include also Bilas, Balae and Inso)', gap: 2 },
      { type: 'checks', options: ['I/We do not know of any relative/s in the government service'], selected: filledRows(v.relatives).length ? [] : 'I/We do not know of any relative/s in the government service', indent: 110 },
      tableBlock(T.relatives, v),
      { type: 'spacer', h: 14 },
      { type: 'para', size: 9.5, indent: 36, text: 'I hereby certify that these are true and correct statements of my assets, liabilities, net worth, business interests and financial connections, including those of my spouse and unmarried children below eighteen (18) years of age living in my household, and that to the best of my knowledge, the above-enumerated are names of my relatives in the government within the fourth civil degree of consanguinity or affinity.', gap: 6 },
      { type: 'para', size: 9.5, indent: 36, text: 'I hereby authorize the Ombudsman or his/her duly authorized representative to obtain and secure from all appropriate government agencies, including the Bureau of Internal Revenue such documents that may show my assets, liabilities, net worth, business interests and financial connections, to include those of my spouse and unmarried children below 18 years of age living with me in my household covering previous years to include the year I first assumed office in government.', gap: 8 },
      { type: 'para', size: 9.5, text: `Date: ${longDate(v.dateSigned)}`, gap: 0 },
      {
        type: 'signatures',
        space: 34,
        items: [
          sign('(Signature of declarant)', v.idType, v.idNo, v.idDate),
          sign('(Signature of co-declarant/spouse)', v.spouseIdType, v.spouseIdNo, v.spouseIdDate),
        ],
      },
      { type: 'para', size: 9.5, text: 'SUBSCRIBED AND SWORN to before me this ____ day of __________, affiant exhibiting to me the above-stated government issued identification card.', gap: 0 },
      { type: 'signature', name: '', title: '(Person administering oath)', width: 220, space: 34 },
    ]
  },
}
