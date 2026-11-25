// Boxed blocks for paper-style forms (IRF, Police Personal File, SALN, PRBS):
// grid, table, bar, textbox, checks, boxes, photoHeader. Text blocks are in pdf.js.
import { INK, LINE, MUTED, SHADE, countCheckLines, drawChecks, wrap } from './pdfCommon.js'

const PAD = 4
const LABEL = 6.8
const VALUE = 9.5
const CHECK_LINE = 14

export function boxBlocks(ctx) {
  const { fonts, clean } = ctx

  function rect(x, top, width, height, fill) {
    ctx.page.drawRectangle({
      x, y: top - height, width, height,
      borderColor: LINE, borderWidth: 0.6,
      ...(fill ? { color: SHADE } : {}),
    })
  }

  function drawLines(lines, { x, y, size, font = fonts.regular, color = INK, width, center }) {
    lines.forEach((l, i) => {
      const lx = center ? x + (width - font.widthOfTextAtSize(l, size)) / 2 : x
      ctx.page.drawText(l, { x: lx, y: y - i * (size + 3), size, font, color })
    })
  }

  // Rows of labelled cells. Each cell: { label, value, w, fill, center, bold, options, selected }.
  // `w` is a share of the row width, not points, so rows line up however many cells they have.
  function grid(b) {
    for (const row of b.rows) {
      const total = row.reduce((s, c) => s + (c.w ?? 1), 0)
      let x = ctx.left
      const cells = row.map((c) => {
        const w = (ctx.width * (c.w ?? 1)) / total
        const inner = w - PAD * 2
        const size = c.size ?? VALUE
        const labelLines = c.label ? wrap(clean(c.label), fonts.bold, c.labelSize ?? LABEL, inner) : []
        const valueLines = c.value ? wrap(clean(c.value), c.bold ? fonts.bold : fonts.regular, size, inner) : []
        const checkLines = c.options ? countCheckLines(ctx, { width: inner, options: c.options }) : 0
        const h =
          PAD + labelLines.length * ((c.labelSize ?? LABEL) + 2) + checkLines * CHECK_LINE +
          valueLines.length * (size + 3) + PAD + 4
        const cell = { ...c, x, w, size, labelLines, valueLines, checkLines, h }
        x += w
        return cell
      })
      const height = Math.max(b.minHeight ?? 26, ...cells.map((c) => Math.max(c.h, c.minHeight ?? 0)))
      ctx.ensure(height)
      const top = ctx.y
      for (const c of cells) {
        rect(c.x, top, c.w, height, c.fill)
        const labelSize = c.labelSize ?? LABEL
        let y = top - PAD - labelSize
        drawLines(c.labelLines, {
          x: c.x + PAD, y, size: labelSize, font: fonts.bold,
          color: c.fill ? INK : MUTED, width: c.w - PAD * 2, center: c.center,
        })
        y -= c.labelLines.length * (labelSize + 2) + (c.labelLines.length ? 3 : 0)
        if (c.options) {
          y -= 6
          drawChecks(ctx, { x: c.x + PAD, y, width: c.w - PAD * 2, options: c.options, selected: c.selected })
          y -= c.checkLines * CHECK_LINE - 4
        }
        y -= c.size - 2
        drawLines(c.valueLines, {
          x: c.x + PAD, y, size: c.size, font: c.bold ? fonts.bold : fonts.regular,
          width: c.w - PAD * 2, center: c.center,
        })
      }
      ctx.y -= height
    }
    ctx.y -= b.gap ?? 0
  }

  // Shaded full-width section title, e.g. ITEM "A" - REPORTING PERSON.
  function bar(b) {
    const lines = [b.text, b.sub].filter(Boolean).map(clean)
    const height = 8 + lines.length * 12
    ctx.ensure(height + 30)
    rect(ctx.left, ctx.y, ctx.width, height, !b.plain)
    lines.forEach((l, i) => {
      const font = i === 0 ? fonts.bold : fonts.regular
      const size = i === 0 ? (b.size ?? 9.5) : 7.5
      const w = font.widthOfTextAtSize(l, size)
      ctx.page.drawText(l, { x: ctx.left + (ctx.width - w) / 2, y: ctx.y - 13 - i * 12, size, font, color: INK })
    })
    ctx.y -= height
  }

  // Column headers plus rows; blank rows pad it to `minRows` so the paper form keeps its look.
  function table(b) {
    const total = b.columns.reduce((s, c) => s + (c.w ?? 1), 0)
    const widths = b.columns.map((c) => (ctx.width * (c.w ?? 1)) / total)
    const filled = b.rows.filter((r) => r.some(Boolean))
    const rows = [...filled, ...Array(Math.max(0, (b.minRows ?? 2) - filled.length)).fill(b.columns.map(() => ''))]

    const headLines = b.columns.map((c, i) => wrap(clean(c.label), fonts.bold, LABEL, widths[i] - PAD * 2))
    const headH = Math.max(...headLines.map((l) => l.length)) * (LABEL + 2) + PAD * 2 + 2

    function header() {
      let x = ctx.left
      const top = ctx.y
      headLines.forEach((lines, i) => {
        rect(x, top, widths[i], headH, true)
        drawLines(lines, { x: x + PAD, y: top - PAD - LABEL, size: LABEL, font: fonts.bold, width: widths[i] - PAD * 2, center: true })
        x += widths[i]
      })
      ctx.y -= headH
    }

    ctx.ensure(headH + 18)
    header()
    for (const row of rows) {
      const cellLines = row.map((v, i) => wrap(clean(v), fonts.regular, 9, widths[i] - PAD * 2))
      const height = Math.max(17, Math.max(...cellLines.map((l) => l.length)) * 12 + PAD * 2)
      if (ctx.y - height < ctx.bottom) {
        ctx.newPage()
        header()
      }
      let x = ctx.left
      cellLines.forEach((lines, i) => {
        rect(x, ctx.y, widths[i], height)
        drawLines(lines, { x: x + PAD, y: ctx.y - PAD - 8, size: 9, width: widths[i] - PAD * 2 })
        x += widths[i]
      })
      ctx.y -= height
    }
    ctx.y -= b.gap ?? 0
  }

  // A bordered box for long free text (IRF narrative). It continues onto the next page
  // instead of overflowing, and is at least `minHeight` tall.
  function textbox(b) {
    const inner = ctx.width - PAD * 2 - 4
    const labelLines = b.label ? wrap(clean(b.label), fonts.bold, LABEL, inner) : []
    const lines = wrap(clean(b.text), fonts.regular, 10, inner)
    let remaining = b.minHeight ?? 120
    let i = 0
    let first = true
    while (first || i < lines.length) {
      ctx.ensure(60)
      const top = ctx.y
      let y = top - PAD - LABEL
      if (first) {
        drawLines(labelLines, { x: ctx.left + PAD, y, size: LABEL, font: fonts.bold, color: MUTED })
        y -= labelLines.length * (LABEL + 2) + 8
      } else y -= 6
      while (i < lines.length && y - 13 > ctx.bottom) {
        ctx.page.drawText(lines[i], { x: ctx.left + PAD + 2, y, size: 10, font: fonts.regular, color: INK })
        y -= 13
        i += 1
      }
      const used = top - y
      const height = i < lines.length ? used : Math.max(used + PAD, Math.min(remaining, top - ctx.bottom))
      rect(ctx.left, top, ctx.width, height)
      remaining -= height
      ctx.y = top - height
      if (i < lines.length) ctx.newPage()
      first = false
    }
    if (b.caption) {
      const c = clean(b.caption)
      const w = fonts.regular.widthOfTextAtSize(c, 7)
      ctx.page.drawText(c, { x: ctx.left + (ctx.width - w) / 2, y: ctx.y + 3, size: 7, font: fonts.regular, color: MUTED })
    }
  }

  // "Label:  [ ] One  [x] Two" outside a grid.
  function checks(b) {
    const label = b.label ? clean(b.label) : ''
    const lw = label ? fonts.bold.widthOfTextAtSize(label, 9) + 10 : 0
    const width = ctx.width - lw - (b.indent ?? 0)
    const lines = countCheckLines(ctx, { width, options: b.options })
    ctx.ensure(lines * CHECK_LINE + 6)
    const x = ctx.left + (b.indent ?? 0)
    if (label) ctx.page.drawText(label, { x, y: ctx.y - 10, size: 9, font: fonts.bold, color: INK })
    drawChecks(ctx, { x: x + lw, y: ctx.y - 10, width, options: b.options, selected: b.selected })
    ctx.y -= lines * CHECK_LINE + (b.gap ?? 6)
  }

  // Empty boxes for thumbmarks, photos and signatures, with a caption above or below.
  function boxes(b) {
    const gap = 14
    const totalW = b.items.reduce((s, it) => s + it.w, 0) + gap * (b.items.length - 1)
    const height = Math.max(...b.items.map((it) => it.h)) + 18
    ctx.ensure(height + 6)
    let x = b.align === 'right' ? ctx.right - totalW : b.align === 'center' ? ctx.left + (ctx.width - totalW) / 2 : ctx.left + (b.indent ?? 0)
    const top = ctx.y - (b.labelAbove ? 14 : 0)
    for (const it of b.items) {
      rect(x, top, it.w, it.h)
      const label = clean(it.label ?? '')
      const lw = fonts.regular.widthOfTextAtSize(label, 8)
      const ly = b.labelAbove ? top + 5 : top - it.h - 11
      ctx.page.drawText(label, { x: x + (it.w - lw) / 2, y: ly, size: 8, font: fonts.regular, color: INK })
      if (it.inside) {
        const t = clean(it.inside)
        const tw = fonts.regular.widthOfTextAtSize(t, 8)
        ctx.page.drawText(t, { x: x + (it.w - tw) / 2, y: top - it.h / 2 - 3, size: 8, font: fonts.regular, color: MUTED })
      }
      x += it.w + gap
    }
    ctx.y -= height + (b.gap ?? 4)
  }

  // Police Personal File top row: 2x2 photo box, form title, and an ID box.
  function photoHeader(b) {
    const h = 82
    ctx.ensure(h + 10)
    const top = ctx.y
    rect(ctx.left, top, 82, h)
    const pl = clean(b.photoLabel ?? '2 x 2 picture')
    const pw = fonts.bold.widthOfTextAtSize(pl, 8)
    ctx.page.drawText(pl, { x: ctx.left + (82 - pw) / 2, y: top - h / 2 - 3, size: 8, font: fonts.bold, color: INK })

    const boxW = 160
    rect(ctx.right - boxW, top, boxW, h)
    b.info.forEach(([label, value], i) => {
      const y = top - 16 - i * 24
      ctx.page.drawText(`${clean(label)}:`, { x: ctx.right - boxW + 6, y, size: 7.5, font: fonts.bold, color: INK })
      ctx.page.drawText(clean(value), { x: ctx.right - boxW + 6, y: y - 10, size: 9, font: fonts.regular, color: INK })
    })

    const title = clean(b.title)
    const tw = fonts.bold.widthOfTextAtSize(title, 15)
    const mid = ctx.left + 82 + (ctx.width - 82 - boxW) / 2
    ctx.page.drawText(title, { x: mid - tw / 2, y: top - h / 2 - 5, size: 15, font: fonts.bold, color: INK })
    ctx.y -= h + 12
  }

  return { grid, bar, table, textbox, checks, boxes, photoHeader }
}
