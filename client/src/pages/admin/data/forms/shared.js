// Helpers shared by the form templates in this folder.

export const STATION = 'San Jose del Monte City Police Station'

export const longDate = (v) =>
  v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' }) : ''

export const shortDate = (v) =>
  v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : ''

// "2026-03-12T14:30" -> "03/12/2026 2:30 PM"
export const dateTime = (v) => {
  if (!v) return ''
  const d = new Date(v)
  return `${d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })} ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}

export const person = (v) => [v.rank, v.name].filter(Boolean).join(' ')

// Blank-line separated text -> paragraphs.
export const paragraphs = (text) =>
  (text ?? '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean)

// Peso amounts typed as "20,000" or "₱20000.50".
export const amount = (v) => Number(String(v ?? '').replace(/[^\d.-]/g, '')) || 0
export const peso = (n) => `₱${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen']
// 2 -> "two (2)", the way memos spell out counts.
export const spelled = (n) => (WORDS[n] ? `${WORDS[n]} (${n})` : String(n))

export function inclusiveDays(from, to) {
  if (!from || !to) return 0
  return Math.round((new Date(to) - new Date(from)) / 86400000) + 1
}

// Fields
export const section = (label) => ({ type: 'section', label })

export const SIGNATORY = [
  { key: 'signatory', label: 'Signatory (rank and name)', type: 'text', placeholder: 'e.g. PLtCol Juan Dela Cruz', required: true },
  { key: 'signatoryTitle', label: 'Signatory position', type: 'text', placeholder: 'e.g. Chief of Police', required: true },
]

// A table input. `columns` carry both the input key and the PDF column width share.
export const tableField = (key, label, columns, rows = 3, defaults) => ({ key, label, type: 'table', columns, rows, defaults })

// The PDF block for a table field.
export const tableBlock = (field, v, minRows = field.rows) => ({
  type: 'table',
  columns: field.columns,
  rows: (v[field.key] ?? []).map((r) => field.columns.map((c) => r[c.key] ?? '')),
  minRows,
})

export const filledRows = (list) => (list ?? []).filter((r) => Object.values(r).some(Boolean))

// 15000 -> "fifteen thousand", for amounts written out in deeds and contracts.
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function underThousand(n) {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const tail = rest < 20 ? ONES[rest] : [TENS[Math.floor(rest / 10)], ONES[rest % 10]].filter(Boolean).join('-')
  return [hundreds ? `${ONES[hundreds]} hundred` : '', tail].filter(Boolean).join(' ')
}

export function inWords(n) {
  let whole = Math.floor(n)
  if (whole === 0) return 'zero'
  const parts = []
  for (const scale of ['', 'thousand', 'million', 'billion']) {
    const chunk = whole % 1000
    if (chunk) parts.unshift([underThousand(chunk), scale].filter(Boolean).join(' '))
    whole = Math.floor(whole / 1000)
    if (!whole) break
  }
  return parts.join(' ')
}
