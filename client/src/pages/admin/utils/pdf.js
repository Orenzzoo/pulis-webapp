// Turns a form template's blocks into an A4 PDF in the browser (pdf-lib, no server).
// Text blocks: header, heading, para, label, fields, rule, item, note, fillLine, signature,
// spacer, pagebreak. Boxed blocks (grid, table, bar, ...) are in pdfBoxes.js; the rating
// table (scoretable) is in pdfScore.js.
// Template options: font ('serif' | 'sans'), margin, border, letterhead (false to drop it).
// A header block can carry `logos: { left, right }` (names from pdfLogos.js).
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { boxBlocks } from './pdfBoxes.js'
import { scoreBlocks } from './pdfScore.js'
import { INK, MUTED, NAVY, cleaner, wrap } from './pdfCommon.js'
import { embedLogos } from './pdfLogos.js'

const A4 = [595.28, 841.89]

const LETTERHEAD = {
  type: 'header',
  lines: [
    'Republic of the Philippines',
    'NATIONAL POLICE COMMISSION',
    'PHILIPPINE NATIONAL POLICE',
    'Bulacan Police Provincial Office',
    ['SAN JOSE DEL MONTE CITY POLICE STATION', { bold: true, size: 12 }],
  ],
  logos: { left: 'pnp', right: 'station' },
  logoH: 64,
  gap: 6,
}

const FONTS = {
  serif: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold, StandardFonts.TimesRomanItalic, StandardFonts.TimesRomanBoldItalic],
  sans: [StandardFonts.Helvetica, StandardFonts.HelveticaBold, StandardFonts.HelveticaOblique, StandardFonts.HelveticaBoldOblique],
}

export async function renderFormPdf(template, values) {
  const pdf = await PDFDocument.create()
  const [regular, bold, italic, boldItalic] = await Promise.all(
    FONTS[template.font ?? 'serif'].map((f) => pdf.embedFont(f)),
  )
  const clean = cleaner(regular)
  pdf.setTitle(clean(template.title(values)))
  pdf.setCreator('PULIS – Police Unified Local Information System')

  const [W, H] = A4
  const margin = template.margin ?? 64
  // One shared drawing state, so the text blocks here and the boxed blocks in
  // pdfBoxes.js move the same cursor (`y`) across the same pages.
  const ctx = {
    page: null,
    y: 0,
    left: margin,
    right: W - margin,
    width: W - margin * 2,
    bottom: Math.max(margin, 36) + 12,
    fonts: { regular, bold, italic, boldItalic },
    clean,
    newPage() {
      ctx.page = pdf.addPage(A4)
      ctx.y = H - Math.max(margin, 36)
      ctx.top = ctx.y
      if (template.border) {
        ctx.page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: NAVY, borderWidth: 2.4 })
        ctx.page.drawRectangle({ x: 27, y: 27, width: W - 54, height: H - 54, borderColor: NAVY, borderWidth: 0.6 })
      }
    },
    // Start a new page if `height` won't fit above the footer.
    ensure(height) {
      if (ctx.y - height < ctx.bottom) ctx.newPage()
    },
  }

  function text(str, { font = regular, size = 12, x = ctx.left, color = INK } = {}) {
    ctx.page.drawText(str, { x, y: ctx.y, size, font, color })
  }

  function aligned(str, font, size, align = 'center', color = INK) {
    const width = font.widthOfTextAtSize(str, size)
    const x = align === 'center' ? (W - width) / 2 : align === 'right' ? ctx.right - width : ctx.left
    text(str, { font, size, x, color })
  }

  const fontOf = (b) => (b.bold && b.italic ? boldItalic : b.bold ? bold : b.italic ? italic : regular)

  const draw = {
    header(b) {
      let prev = null
      let top = null
      for (const l of b.lines) {
        const [str, opts = {}] = Array.isArray(l) ? l : [l]
        const size = opts.size ?? 10.5
        // A bigger line needs the extra height above it, or it runs into the line before.
        if (prev && size > prev) ctx.y -= size - prev
        prev = size
        ctx.ensure(size + 6)
        top ??= ctx.y + size * 0.75
        aligned(clean(str), opts.bold ? bold : regular, size)
        ctx.y -= size + 4
      }
      if (b.logos) {
        // Logos hang from the top of the first line; the block ends below whichever is taller.
        const h = b.logoH ?? 58
        for (const side of ['left', 'right']) {
          const img = ctx.logos[b.logos[side]]
          if (!img) continue
          const w = (img.width / img.height) * h
          const x = side === 'left' ? ctx.left : ctx.right - w
          ctx.page.drawImage(img, { x, y: top - h, width: w, height: h })
        }
        ctx.y = Math.min(ctx.y, top - h - 4)
      }
      ctx.y -= b.gap ?? 14
    },
    heading(b) {
      const size = b.size ?? 14
      ctx.ensure(size + 20)
      const str = clean(b.text)
      aligned(str, bold, size, b.align)
      if (b.underline) {
        const w = bold.widthOfTextAtSize(str, size)
        const x = b.align === 'left' ? ctx.left : (W - w) / 2
        ctx.page.drawLine({ start: { x, y: ctx.y - 2 }, end: { x: x + w, y: ctx.y - 2 }, thickness: 0.8, color: INK })
      }
      ctx.y -= size + (b.gap ?? 18)
    },
    label(b) {
      ctx.ensure(24)
      text(clean(b.text).toUpperCase(), { font: bold, size: 10.5, color: MUTED })
      ctx.y -= 18
    },
    // `indent` indents the first line only, the way typed letters start a paragraph.
    para(b) {
      const size = b.size ?? 12
      const font = fontOf(b)
      const indent = b.indent ?? 0
      wrap(clean(b.text), font, size, ctx.width, indent).forEach((l, i) => {
        ctx.ensure(size + 6)
        if (b.align) aligned(l, font, size, b.align, b.muted ? MUTED : INK)
        else text(l, { font, size, color: b.muted ? MUTED : INK, x: ctx.left + (i === 0 ? indent : 0) })
        ctx.y -= size * 1.4
      })
      ctx.y -= b.gap ?? 10
    },
    // Label/value rows. `colon` lays them out memo-style: FOR   :   value
    fields(b) {
      const size = b.size ?? 12
      const labelW = b.labelW ?? 150
      const x = ctx.left + (b.indent ?? 0)
      const valueX = b.colon ? x + labelW + 16 : x + labelW
      // Text sits on the baseline, so right under a table it needs room for its own height.
      ctx.y -= b.space ?? 0
      for (const [label, value, opts = {}] of b.rows) {
        const lines = wrap(clean(value), opts.bold ? bold : regular, size, ctx.right - valueX)
        ctx.ensure(lines.length * (size + 5))
        text(b.colon ? clean(label) : `${clean(label)}:`, { font: b.colon ? regular : bold, size, x })
        if (b.colon) text(':', { size, x: x + labelW })
        for (const l of lines) {
          text(l, { x: valueX, size, font: opts.bold ? bold : regular })
          ctx.y -= size + 5
        }
        ctx.y -= b.rowGap ?? 4
      }
      ctx.y -= 8
    },
    rule(b) {
      ctx.ensure(16)
      const line = (y, thickness) =>
        ctx.page.drawLine({ start: { x: ctx.left, y }, end: { x: ctx.right, y }, thickness, color: b.double ? INK : MUTED })
      line(ctx.y + 4, b.double ? 1.2 : 0.6)
      if (b.double) line(ctx.y + 1, 0.6)
      ctx.y -= b.gap ?? 18
    },
    // Numbered or lettered paragraph with a hanging indent: "1.  text" or "II  TITLE".
    item(b) {
      const size = b.size ?? 11.5
      const x = ctx.left + (b.indent ?? 0)
      const textX = x + (b.markerW ?? 26)
      const width = ctx.right - textX
      const lines = [
        ...(b.title ? [[clean(b.title), b.titleBold === false ? regular : bold]] : []),
        ...(b.text ? wrap(clean(b.text), regular, size, width).map((l) => [l, regular]) : []),
      ]
      ctx.ensure(size + 6)
      text(clean(b.marker), { size, x, font: b.title && b.titleBold !== false ? bold : regular })
      for (const [l, font] of lines) {
        ctx.ensure(size + 6)
        text(l, { size, x: textX, font })
        ctx.y -= size * 1.4
      }
      ctx.y -= b.gap ?? 8
    },
    note(b) {
      ctx.y -= b.space ?? 10
      for (const l of wrap(clean(b.text), bold, b.size ?? 10.5, ctx.width - 40)) {
        ctx.ensure(16)
        aligned(l, bold, b.size ?? 10.5)
        ctx.y -= 14
      }
      ctx.y -= 6
    },
    // "(Rank/Name):" with the answer written on a line below it.
    fillLine(b) {
      ctx.ensure(40)
      text(clean(b.label), { font: boldItalic, size: 10.5, x: ctx.left + 10 })
      ctx.y -= 18
      text(clean(b.value), { size: 11, x: ctx.left + 14 })
      ctx.page.drawLine({ start: { x: ctx.left, y: ctx.y - 4 }, end: { x: ctx.left + ctx.width * 0.8, y: ctx.y - 4 }, thickness: 0.7, color: INK })
      ctx.y -= 24
    },
    signature(b) {
      const boxW = b.width ?? 230
      const titles = clean(b.title ?? '').split('\n').filter(Boolean)
      ctx.ensure(64 + titles.length * 13)
      ctx.y -= b.space ?? 36
      const x = b.align === 'left' ? ctx.left : b.align === 'center' ? (W - boxW) / 2 : ctx.right - boxW
      const mid = x + boxW / 2
      // Memos print the name with no line; forms want a line to sign on.
      const centered = b.line !== false
      const name = clean(b.name).replace(/\s*\n\s*/g, ' ').toUpperCase() // one line, whatever was pasted
      if (name) {
        const maxW = centered ? boxW : ctx.right - x
        let size = 12
        while (size > 8.5 && bold.widthOfTextAtSize(name, size) > maxW) size -= 0.5
        const width = bold.widthOfTextAtSize(name, size)
        ctx.page.drawText(name, { x: centered ? mid - width / 2 : x, y: ctx.y + 4, size, font: bold, color: INK })
      }
      if (b.line !== false) {
        ctx.page.drawLine({ start: { x, y: ctx.y + 1 }, end: { x: x + boxW, y: ctx.y + 1 }, thickness: 0.8, color: INK })
      }
      ctx.y -= 14
      for (const t of titles) {
        const tw = regular.widthOfTextAtSize(t, 10.5)
        ctx.page.drawText(t, { x: centered ? mid - tw / 2 : x, y: ctx.y, size: 10.5, font: regular, color: centered ? MUTED : INK })
        ctx.y -= 13
      }
      ctx.y -= b.gap ?? 12
    },
    // Signature lines side by side, each with a caption and optional small lines under it.
    // Optional per item: `label` above the space ("Conformed:"), `name` printed on the line.
    signatures(b) {
      const gap = b.gapX ?? 30
      const w = (ctx.width - gap * (b.items.length - 1)) / b.items.length
      const tallest = Math.max(...b.items.map((it) => (it.lines ?? []).length))
      const space = b.space ?? 36
      ctx.ensure(space + 26 + tallest * 11)
      if (b.items.some((it) => it.label)) {
        b.items.forEach((it, i) => {
          if (it.label) ctx.page.drawText(clean(it.label), { x: ctx.left + i * (w + gap), y: ctx.y, size: 9, font: regular, color: INK })
        })
      }
      ctx.y -= space
      b.items.forEach((it, i) => {
        const x = ctx.left + i * (w + gap)
        if (it.name) {
          const name = clean(it.name).toUpperCase()
          const size = bold.widthOfTextAtSize(name, 9.5) > w ? 8 : 9.5
          const nw = bold.widthOfTextAtSize(name, size)
          ctx.page.drawText(name, { x: x + Math.max(0, (w - nw) / 2), y: ctx.y + 3, size, font: bold, color: INK })
        }
        ctx.page.drawLine({ start: { x, y: ctx.y }, end: { x: x + w, y: ctx.y }, thickness: 0.8, color: INK })
        const cap = clean(it.title)
        const cw = italic.widthOfTextAtSize(cap, 9)
        ctx.page.drawText(cap, { x: x + (w - cw) / 2, y: ctx.y - 11, size: 9, font: italic, color: MUTED })
        ;(it.lines ?? []).forEach((l, j) => {
          const str = clean(l)
          const lx = b.center ? x + Math.max(0, (w - regular.widthOfTextAtSize(str, 8.5)) / 2) : x
          ctx.page.drawText(str, { x: lx, y: ctx.y - 26 - j * 11, size: 8.5, font: regular, color: INK })
        })
      })
      ctx.y -= 26 + tallest * 11 + (b.gap ?? 8)
    },
    spacer(b) {
      ctx.y -= b.h ?? 12
    },
    // Skipped when the content before it already spilled onto a fresh page.
    pagebreak() {
      if (ctx.y < ctx.top) ctx.newPage()
    },
    ...boxBlocks(ctx),
    ...scoreBlocks(ctx),
  }

  const blocks = template.blocks(values)
  const header = template.letterhead === false ? [] : [LETTERHEAD]
  ctx.logos = await embedLogos(pdf, [...header, ...blocks].flatMap((b) => Object.values(b.logos ?? {})))

  ctx.newPage()

  if (header.length) {
    draw.header(LETTERHEAD)
    ctx.page.drawLine({ start: { x: ctx.left, y: ctx.y }, end: { x: ctx.right, y: ctx.y }, thickness: 1.2, color: INK })
    ctx.y -= 34
  }

  // Boxes end exactly at their bottom edge, while text is drawn upward from its baseline,
  // so text right after a box needs a line of space or it sits on the border.
  const BOXES = new Set(['grid', 'bar', 'table', 'textbox', 'scoretable'])
  let prev = null
  for (const block of blocks) {
    if (BOXES.has(prev) && !BOXES.has(block.type) && block.type !== 'spacer') ctx.y -= 12
    draw[block.type](block)
    prev = block.type
  }

  // Footer on every page
  const pages = pdf.getPages()
  const stamp = new Date().toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })
  pages.forEach((p, i) => {
    const str = clean(`Generated with PULIS · ${stamp} · Page ${i + 1} of ${pages.length}`)
    p.drawText(str, { x: ctx.left, y: Math.max(margin, 36) - 18, size: 8, font: regular, color: MUTED })
  })

  const bytes = await pdf.save()
  return new Blob([bytes], { type: 'application/pdf' })
}

export function pdfFileName(title) {
  return `${title.replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) || 'form'}.pdf`
}
