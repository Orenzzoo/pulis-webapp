// Turns a form template's blocks into an A4 PDF in the browser (pdf-lib, no server).
// Block types: heading, para, label, fields, rule, signature. See data/formTemplates.js.
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'

const A4 = [595.28, 841.89]
const MARGIN = 64
const INK = rgb(0.1, 0.12, 0.18)
const MUTED = rgb(0.42, 0.45, 0.52)

const LETTERHEAD = [
  ['Republic of the Philippines', false],
  ['NATIONAL POLICE COMMISSION', false],
  ['PHILIPPINE NATIONAL POLICE', false],
  ['Bulacan Police Provincial Office', false],
  ['SAN JOSE DEL MONTE CITY POLICE STATION', true],
]

// Standard PDF fonts only cover Latin-1-ish text; swap anything else so typing an emoji
// or a peso sign can't crash the export.
function cleaner(font) {
  const supported = new Set(font.getCharacterSet())
  const swaps = { '₱': 'PHP ', '“': '"', '”': '"', '‘': "'", '’': "'" }
  return (text) =>
    [...String(text ?? '')]
      .map((ch) => swaps[ch] ?? (supported.has(ch.codePointAt(0)) || ch === '\n' ? ch : '?'))
      .join('')
}

function wrap(text, font, size, width) {
  const lines = []
  for (const paragraph of text.split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= width || !line) line = next
      else {
        lines.push(line)
        line = word
      }
    }
    lines.push(line)
  }
  return lines
}

export async function renderFormPdf(template, values) {
  const pdf = await PDFDocument.create()
  const regular = await pdf.embedFont(StandardFonts.TimesRoman)
  const bold = await pdf.embedFont(StandardFonts.TimesRomanBold)
  const clean = cleaner(regular)
  pdf.setTitle(clean(template.title(values)))
  pdf.setCreator('PULIS – Police Unified Local Information System')

  const [W, H] = A4
  const textW = W - MARGIN * 2
  let page
  let y

  function newPage() {
    page = pdf.addPage(A4)
    y = H - MARGIN
  }

  // Start a new page if `height` won't fit above the footer.
  function ensure(height) {
    if (y - height < MARGIN + 24) newPage()
  }

  function line(text, { font = regular, size = 12, x = MARGIN, color = INK } = {}) {
    page.drawText(text, { x, y, size, font, color })
  }

  function centered(text, font, size, color = INK) {
    const width = font.widthOfTextAtSize(text, size)
    line(text, { font, size, x: (W - width) / 2, color })
  }

  newPage()

  // Letterhead
  for (const [text, strong] of LETTERHEAD) {
    centered(text, strong ? bold : regular, strong ? 12 : 10.5)
    y -= strong ? 18 : 14
  }
  page.drawLine({ start: { x: MARGIN, y }, end: { x: W - MARGIN, y }, thickness: 1.2, color: INK })
  y -= 34

  const draw = {
    heading(b) {
      ensure(30)
      centered(clean(b.text), bold, 14)
      y -= 32
    },
    label(b) {
      ensure(24)
      line(clean(b.text).toUpperCase(), { font: bold, size: 10.5, color: MUTED })
      y -= 18
    },
    para(b) {
      for (const l of wrap(clean(b.text), regular, 12, textW)) {
        ensure(18)
        line(l)
        y -= 17
      }
      y -= 10
    },
    fields(b) {
      const labelW = 150
      for (const [label, value] of b.rows) {
        const lines = wrap(clean(value), regular, 12, textW - labelW)
        ensure(lines.length * 17)
        line(`${clean(label)}:`, { font: bold })
        for (const l of lines) {
          line(l, { x: MARGIN + labelW })
          y -= 17
        }
        y -= 4
      }
      y -= 8
    },
    rule() {
      ensure(16)
      page.drawLine({ start: { x: MARGIN, y: y + 4 }, end: { x: W - MARGIN, y: y + 4 }, thickness: 0.6, color: MUTED })
      y -= 18
    },
    signature(b) {
      const boxW = 230
      ensure(80)
      y -= 36
      const x = b.align === 'left' ? MARGIN : W - MARGIN - boxW
      const mid = x + boxW / 2
      const name = clean(b.name).toUpperCase()
      if (name) {
        const width = bold.widthOfTextAtSize(name, 12)
        page.drawText(name, { x: mid - width / 2, y: y + 4, size: 12, font: bold, color: INK })
      }
      page.drawLine({ start: { x, y: y + 1 }, end: { x: x + boxW, y: y + 1 }, thickness: 0.8, color: INK })
      y -= 14
      const title = clean(b.title)
      const tw = regular.widthOfTextAtSize(title, 10.5)
      page.drawText(title, { x: mid - tw / 2, y, size: 10.5, font: regular, color: MUTED })
      y -= 24
    },
  }

  for (const block of template.blocks(values)) draw[block.type](block)

  // Footer on every page
  const pages = pdf.getPages()
  const stamp = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
  pages.forEach((p, i) => {
    const text = clean(`Generated with PULIS · ${stamp} · Page ${i + 1} of ${pages.length}`)
    p.drawText(text, { x: MARGIN, y: MARGIN - 28, size: 8.5, font: regular, color: MUTED })
  })

  const bytes = await pdf.save()
  return new Blob([bytes], { type: 'application/pdf' })
}

export function pdfFileName(title) {
  return `${title.replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'form'}.pdf`
}
