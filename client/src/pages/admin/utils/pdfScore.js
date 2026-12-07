// Rating table for evaluation forms (PCOPERF 2A): part and dimension cells span their rows,
// like merged cells on the paper form; each row shows points x rating = weighted score.
import { INK, LINE, SHADE, wrap } from './pdfCommon.js'

const PAD = 3

export function scoreBlocks(ctx) {
  const { fonts, clean } = ctx

  function rect(x, top, width, height, fill) {
    ctx.page.drawRectangle({ x, y: top - height, width, height, borderColor: LINE, borderWidth: 0.6, ...(fill ? { color: SHADE } : {}) })
  }

  function lines(text, x, top, width, { size, font = fonts.regular, center = false }) {
    wrap(clean(text), font, size, width - PAD * 2).forEach((l, i) => {
      const w = font.widthOfTextAtSize(l, size)
      ctx.page.drawText(l, { x: center ? x + (width - w) / 2 : x + PAD, y: top - PAD - size - i * (size + 2), size, font, color: INK })
    })
  }

  // b: { size, headers: [8 labels, '' over the x and = columns], parts: [{ label, dims: [{ label, rows: [{ text, points, rating, weighted }] }] }] }
  function scoretable(b) {
    const size = b.size ?? 8
    // Narrow columns 4 and 6 hold the x and = signs between points, rating and weighted score,
    // as on the paper form.
    const shares = [0.07, 0.17, 0.41, 0.1, 0.03, 0.1, 0.03, 0.09]
    const widths = shares.map((s) => ctx.width * s)
    const xs = widths.map((_, i) => ctx.left + widths.slice(0, i).reduce((a, w) => a + w, 0))
    const lineH = size + 2

    const rowHeight = (r) => Math.max(size + PAD * 2 + 3, wrap(clean(r.text), fonts.regular, size, widths[2] - PAD * 2).length * lineH + PAD * 2 + 1)
    const cellHeight = (text, i, font = fonts.bold) => wrap(clean(text), font, size, widths[i] - PAD * 2).length * lineH + PAD * 2 + 1
    const headH = Math.max(...b.headers.map((h, i) => cellHeight(h, i)))

    function header() {
      b.headers.forEach((h, i) => {
        rect(xs[i], ctx.y, widths[i], headH, true)
        lines(h, xs[i], ctx.y, widths[i], { size, font: fonts.bold, center: true })
      })
      ctx.y -= headH
    }

    ctx.ensure(headH + 60)
    header()
    for (const part of b.parts) {
      // A part never splits across pages, so its spanning cell stays in one piece.
      const dimHeights = part.dims.map((d) => Math.max(d.rows.reduce((s, r) => s + rowHeight(r), 0), cellHeight(d.label, 1)))
      const partH = Math.max(dimHeights.reduce((s, h) => s + h, 0), cellHeight(part.label, 0))
      if (ctx.y - partH < ctx.bottom) {
        ctx.newPage()
        header()
      }
      const partTop = ctx.y
      rect(xs[0], partTop, widths[0], partH)
      lines(part.label, xs[0], partTop, widths[0], { size, font: fonts.bold, center: true })

      part.dims.forEach((dim, d) => {
        const dimTop = ctx.y
        rect(xs[1], dimTop, widths[1], dimHeights[d])
        lines(dim.label, xs[1], dimTop, widths[1], { size, font: fonts.bold })
        for (const r of dim.rows) {
          const h = rowHeight(r)
          rect(xs[2], ctx.y, widths[2], h)
          lines(r.text, xs[2], ctx.y, widths[2], { size })
          ;[r.points, '×', r.rating, '=', r.weighted].forEach((v, k) => {
            rect(xs[3 + k], ctx.y, widths[3 + k], h)
            lines(String(v ?? ''), xs[3 + k], ctx.y, widths[3 + k], { size, center: true, font: k === 4 ? fonts.bold : fonts.regular })
          })
          ctx.y -= h
        }
        // A dimension whose name is taller than its rows: pad the row columns.
        const used = dimTop - ctx.y
        if (used < dimHeights[d]) {
          for (let k = 2; k < widths.length; k++) rect(xs[k], ctx.y, widths[k], dimHeights[d] - used)
          ctx.y = dimTop - dimHeights[d]
        }
      })
      ctx.y = partTop - partH
    }
    ctx.y -= b.gap ?? 0
  }

  return { scoretable }
}
