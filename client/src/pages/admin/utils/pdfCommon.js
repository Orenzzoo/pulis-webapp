// Shared pieces for the PDF builders (pdf.js, pdfBoxes.js).
import { rgb } from 'pdf-lib'

export const INK = rgb(0.1, 0.12, 0.18)
export const MUTED = rgb(0.42, 0.45, 0.52)
export const LINE = rgb(0.2, 0.22, 0.28)
export const SHADE = rgb(0.86, 0.87, 0.9)
export const NAVY = rgb(0.04, 0.11, 0.32)

// Standard PDF fonts only cover Latin-1-ish text; swap anything else so typing an emoji
// or a peso sign can't crash the export.
export function cleaner(font) {
  const supported = new Set(font.getCharacterSet())
  const swaps = { '₱': 'PHP ', '“': '"', '”': '"', '‘': "'", '’': "'", '–': '-', '—': '-', '\t': '    ', '\r': '' }
  return (text) =>
    [...String(text ?? '')]
      .map((ch) => swaps[ch] ?? (supported.has(ch.codePointAt(0)) || ch === '\n' ? ch : '?'))
      .join('')
}

// Break a word that is wider than the line on its own (an email in a narrow cell).
function splitLong(word, font, size, width) {
  if (font.widthOfTextAtSize(word, size) <= width) return [word]
  const parts = []
  let part = ''
  for (const ch of word) {
    if (part && font.widthOfTextAtSize(part + ch, size) > width) {
      parts.push(part)
      part = ''
    }
    part += ch
  }
  return [...parts, part]
}

// `firstIndent` shortens the very first line, for paragraphs whose first line is indented.
export function wrap(text, font, size, width, firstIndent = 0) {
  const lines = []
  for (const paragraph of String(text).split('\n')) {
    let line = ''
    const words = paragraph.split(/\s+/).filter(Boolean).flatMap((w) => splitLong(w, font, size, width))
    for (const word of words) {
      const next = line ? `${line} ${word}` : word
      const room = lines.length ? width : width - firstIndent
      if (font.widthOfTextAtSize(next, size) <= room || !line) line = next
      else {
        lines.push(line)
        line = word
      }
    }
    lines.push(line)
  }
  return lines
}

// A small square with an X when ticked. (x, y) is the box's bottom-left corner.
export function checkbox(page, x, y, size, on) {
  page.drawRectangle({ x, y, width: size, height: size, borderColor: LINE, borderWidth: 0.7 })
  if (!on) return
  const p = size * 0.2
  page.drawLine({ start: { x: x + p, y: y + p }, end: { x: x + size - p, y: y + size - p }, thickness: 1, color: INK })
  page.drawLine({ start: { x: x + p, y: y + size - p }, end: { x: x + size - p, y: y + p }, thickness: 1, color: INK })
}

// Option labels with a box each, flowing onto new lines when they run out of room.
// Returns the number of lines used. `y` is the text baseline of the first line.
export function drawChecks(ctx, { x, y, width, options, selected, size = 9 }) {
  const picked = new Set([selected].flat().filter(Boolean))
  const box = size * 0.95
  const lineH = size + 5
  let cx = x
  let lines = 1
  for (const option of options) {
    const label = ctx.clean(option)
    const w = box + 4 + ctx.fonts.regular.widthOfTextAtSize(label, size) + 12
    if (cx > x && cx + w > x + width) {
      cx = x
      lines += 1
    }
    const ly = y - (lines - 1) * lineH
    checkbox(ctx.page, cx, ly - 1, box, picked.has(option))
    ctx.page.drawText(label, { x: cx + box + 4, y: ly, size, font: ctx.fonts.regular, color: INK })
    cx += w
  }
  return lines
}

// How many lines drawChecks will need, so a row can be sized before drawing.
export function countCheckLines(ctx, { width, options, size = 9 }) {
  const box = size * 0.95
  let cx = 0
  let lines = 1
  for (const option of options) {
    const w = box + 4 + ctx.fonts.regular.widthOfTextAtSize(ctx.clean(option), size) + 12
    if (cx > 0 && cx + w > width) {
      cx = 0
      lines += 1
    }
    cx += w
  }
  return lines
}
