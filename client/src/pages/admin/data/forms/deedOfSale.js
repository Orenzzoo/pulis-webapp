// Deed of Sale of Firearm, laid out like the notarized sample the admin office handed over
// (Dec 2026). Names, addresses and firearm numbers from that sample are prefilled only from the
// gitignored local file (see localDefaults.js); the repo keeps the wording and blank fields.
import { amount, inWords, section } from './shared.js'
import { withLocalDefaults } from './localDefaults.js'

const text = (key, label, extra) => ({ key, label, type: 'text', ...extra })

// 14 -> "14th"
const ordinal = (n) => {
  const tens = n % 100
  const suffix = tens > 10 && tens < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return `${n}${suffix}`
}

// "this 14th day of December 2026", or blanks to write in by hand.
function signedOn(date) {
  if (!date) return 'this ____ day of ____________, ______'
  const d = new Date(`${date}T00:00:00`)
  return `this ${ordinal(d.getDate())} day of ${d.toLocaleDateString('en-PH', { month: 'long' })} ${d.getFullYear()}`
}

// "FIFTEEN THOUSAND PESOS (Php 15,000.00)"
function price(v) {
  const n = amount(v.price)
  if (!n) return '____________ PESOS (Php ________)'
  const cents = Math.round((n % 1) * 100)
  const words = `${inWords(n)} pesos${cents ? ` and ${cents}/100` : ''}`.toUpperCase()
  return `${words} (Php ${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
}

const caps = (s) => (s ?? '').toUpperCase()

export const DEED_OF_SALE_FIREARM = withLocalDefaults({
  id: 'deed-of-sale-firearm',
  name: 'Deed of Sale of Firearm',
  description: 'Sale of a firearm from vendor to vendee, with the firearm details and the notary acknowledgment.',
  category: 'Legal documents',
  docType: 'issue_document',
  font: 'serif',
  margin: 54,
  letterhead: false,
  fields: [
    section('Vendor'),
    text('vendorName', 'Vendor name', { required: true }),
    text('vendorStatus', 'Citizenship, age and civil status', { default: 'Filipino, of legal age, married' }),
    text('vendorAddress', 'Residence and post address'),
    text('vendorPnpId', 'PNP ID no.'),

    section('Vendee'),
    text('vendeeName', 'Vendee name', { required: true }),
    text('vendeeStatus', 'Citizenship, age and civil status', { default: 'Filipino, of legal age, married' }),
    text('vendeeAddress', 'Residence and post office address'),
    text('vendeeOsca', 'OSCA no.'),

    section('Sale'),
    text('price', 'Price in pesos', { required: true, default: '15,000', placeholder: 'e.g. 15,000' }),
    text('kind', 'Kind/make', { required: true, default: 'PISTL/ARMSCOR' }),
    text('model', 'Model/caliber', { required: true, default: 'M1911 FS PS/45' }),
    text('serialNo', 'Serial no.', { required: true }),
    text('licenseNo', 'FA lic. no.'),
    text('controlNo', 'Control no.'),
    { key: 'signedDate', label: 'Date signed (leave blank to write it in by hand)', type: 'date' },
    text('signedPlace', 'Place signed', { default: 'City of Malolos, Bulacan' }),

    section('Notary acknowledgment'),
    text('notaryCity', 'Notary city/province', { default: 'City of Malolos, Bulacan' }),
    text('notaryName', 'Notary public'),
    { key: 'notaryDetails', label: 'Notary details (one per line: commission, PTR, IBP, roll no.)', type: 'textarea', rows: 4 },
    text('docNo', 'Doc. no.'),
    text('pageNo', 'Page no.'),
    text('bookNo', 'Book no.'),
    text('series', 'Series of'),
  ],

  title: (v) => `Deed of Sale of Firearm – ${v.vendorName} to ${v.vendeeName}`,

  blocks: (v) => [
    { type: 'heading', text: 'DEED OF SALE OF FIREARM', size: 13, gap: 14 },
    { type: 'para', size: 10.5, bold: true, gap: 6, text: 'KNOW ALL MEN BY THESE PRESENTS:' },
    {
      type: 'para',
      size: 10.5,
      gap: 6,
      indent: 36,
      text: `I, ${caps(v.vendorName)}, ${v.vendorStatus}, with residence and post-address at ${v.vendorAddress || '____________'}, FOR AND IN CONSIDERATION OF THE SUM OF ${price(v)}, Philippine Currency, to me in hand paid to my full satisfaction by ${caps(v.vendeeName)}, ${v.vendeeStatus}, with residence and post office address at ${v.vendeeAddress || '____________'}; DO HEREBY SELL, CEDE, TRANSFER AND CONVEY unto the said vendee, his heirs and assigns, that FIREARM which is specifically described as follows:`,
    },
    {
      type: 'fields',
      size: 10.5,
      colon: true,
      indent: 90,
      labelW: 110,
      rowGap: 0,
      rows: [
        ['KIND/MAKE', v.kind, { bold: true }],
        ['MODEL/CALIBER', v.model, { bold: true }],
        ['SERIAL NO.', v.serialNo, { bold: true }],
        ['FA LIC. NO.', v.licenseNo, { bold: true }],
        ['CONTROL NO.', v.controlNo, { bold: true }],
      ],
    },
    {
      type: 'para',
      size: 10.5,
      gap: 6,
      indent: 36,
      text: 'That I hereby warrant unto the said VENDEE full title and ownership over the FIREARM above-described, free from liens and encumbrances, in favor of any person or entity.',
    },
    {
      type: 'para',
      size: 10.5,
      gap: 6,
      indent: 36,
      text: `IN WITNESS WHEREOF, WE have hereunto set my hand ${signedOn(v.signedDate)} at ${v.signedPlace || '____________'}.`,
    },
    {
      type: 'signatures',
      space: 30,
      gapX: 50,
      center: true,
      items: [
        { name: v.vendorName, title: 'Vendor', lines: [`PNP ID No. ${v.vendorPnpId || '____________'}`] },
        { name: v.vendeeName, title: 'Vendee', lines: [`OSCA No. ${v.vendeeOsca || '____________'}`] },
      ],
    },
    { type: 'para', size: 10.5, bold: true, gap: 6, text: 'SIGNED IN THE PRESENCE OF:' },
    { type: 'signatures', space: 18, gapX: 50, items: [{ title: '' }, { title: '' }] },
    { type: 'heading', text: 'ACKNOWLEDGMENT', size: 11.5, gap: 10 },
    { type: 'para', size: 10.5, bold: true, gap: 0, text: 'REPUBLIC OF THE PHILIPPINES )' },
    { type: 'para', size: 10.5, bold: true, gap: 6, text: `${caps(v.notaryCity)} ) S.S.` },
    {
      type: 'para',
      size: 10.5,
      gap: 6,
      indent: 36,
      text: `BEFORE ME, a Notary Public for and in the ${v.notaryCity || '____________'}, personally came and appeared the both parties together with their ID's written below their names and they acknowledged to me that the same is their own free act and deed.`,
    },
    { type: 'para', size: 10.5, bold: true, gap: 6, indent: 36, text: 'WITNESS MY HAND AND SEAL' },
    {
      type: 'signature',
      name: v.notaryName,
      title: ['Notary Public', ...(v.notaryDetails ?? '').split('\n')].join('\n'),
      space: 22,
      width: 220,
      gap: 0,
    },
    {
      type: 'fields',
      size: 10,
      colon: true,
      labelW: 60,
      rowGap: 0,
      rows: [
        ['Doc. No.', v.docNo],
        ['Page No.', v.pageNo],
        ['Book No.', v.bookNo],
        ['Series of', v.series],
      ],
    },
  ],
})
