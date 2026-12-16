// The Chief's sign-off stamp: puts an "APPROVED" box with the signature image, name, title and
// date at the bottom right of the PDF's last page. Runs in the browser; pdf-lib loads only when
// someone signs. Returns a new PDF Blob; the original file is left as it was.
//
// When the backend exists, this moves to the server so a signature can't be stamped without the
// Chief's account, and the signed file is kept next to the original.

const NAVY = [11 / 255, 29 / 255, 81 / 255]
const BLUE = [23 / 255, 71 / 255, 166 / 255]

export function isPdf(file) {
  return Boolean(file) && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name ?? ''))
}

// "Holiday-plan.pdf" -> "Holiday-plan-signed.pdf"
export function signedName(name) {
  return name.replace(/(\.pdf)?$/i, '-signed.pdf')
}

export async function stampSignature(pdfUrl, { signature, name, title, date }) {
  if (!pdfUrl) throw new Error('PDF file link is unavailable.')
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib')
  const res = await fetch(pdfUrl)
  if (!res.ok) throw new Error(`Could not load PDF (HTTP ${res.status}).`)
  const bytes = await res.arrayBuffer()
  const pdf = await PDFDocument.load(bytes)
  const page = pdf.getPages().at(-1)
  const { width } = page.getSize()
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const regular = await pdf.embedFont(StandardFonts.Helvetica)
  const navy = rgb(...NAVY)
  const blue = rgb(...BLUE)
  // Standard PDF fonts only support WinAnsi characters; swap unsupported chars so stamping never throws.
  const supported = new Set(bold.getCharacterSet())
  const swaps = { '“': '"', '”': '"', '‘': "'", '’': "'", '–': '-', '—': '-', '\r': '', '\n': ' ' }
  const clean = (s) =>
    [...String(s ?? '')]
      .map((ch) => swaps[ch] ?? (supported.has(ch.codePointAt(0)) ? ch : '?'))
      .join('')
  const safeDate = clean(date)
  const safeName = clean(name).toUpperCase()
  const safeTitle = clean(title)

  // Box: 210 × 118 pt, 36 pt from the right and bottom edges.
  const w = 210
  const h = 118
  const x = width - w - 36
  const y = 36
  page.drawRectangle({ x, y, width: w, height: h, borderColor: blue, borderWidth: 1.4, color: rgb(1, 1, 1), opacity: 0.92 })
  page.drawText('APPROVED', { x: x + 10, y: y + h - 18, size: 10, font: bold, color: blue })
  page.drawText(safeDate, { x: x + w - 10 - regular.widthOfTextAtSize(safeDate, 8), y: y + h - 17, size: 8, font: regular, color: navy })

  if (signature) {
    const png = await pdf.embedPng(signature)
    // Fit the signature in a 180 × 46 area, keeping its shape.
    const scale = Math.min(180 / png.width, 46 / png.height)
    const sw = png.width * scale
    const sh = png.height * scale
    page.drawImage(png, { x: x + (w - sw) / 2, y: y + 40 + (46 - sh) / 2, width: sw, height: sh })
  }

  page.drawLine({ start: { x: x + 14, y: y + 36 }, end: { x: x + w - 14, y: y + 36 }, thickness: 0.6, color: navy })
  const center = (text, font, maxSize, ty) => {
    let size = maxSize
    while (size > 6.5 && font.widthOfTextAtSize(text, size) > w - 20) size -= 0.5
    page.drawText(text, { x: x + (w - font.widthOfTextAtSize(text, size)) / 2, y: ty, size, font, color: navy })
  }
  center(safeName, bold, 9, y + 22)
  center(safeTitle, regular, 8, y + 10)

  const out = await pdf.save()
  return new Blob([out], { type: 'application/pdf' })
}
