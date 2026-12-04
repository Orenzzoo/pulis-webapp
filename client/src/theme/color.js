// Small colour helpers for the Appearance colour wheel. Hex is "#rrggbb"; HSL is
// { h: 0–360, s: 0–100, l: 0–100 }.

export function isHex(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function rgbToHex([r, g, b]) {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

export function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: h * 60, s: s * 100, l: l * 100 }
}

export function hslToHex({ h, s, l }) {
  const S = s / 100
  const L = l / 100
  const k = (n) => (n + h / 30) % 12
  const a = S * Math.min(L, 1 - L)
  const f = (n) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255])
}

// WCAG contrast of white text on this colour (4.5 is the bar for normal text).
export function contrastWithWhite(hex) {
  const lum = hexToRgb(hex)
    .map((v) => v / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  const L = 0.2126 * lum[0] + 0.7152 * lum[1] + 0.0722 * lum[2]
  return 1.05 / (L + 0.05)
}

// A slightly darker shade for hover.
export function darker(hex, by = 8) {
  const c = hexToHsl(hex)
  return hslToHex({ ...c, l: Math.max(0, c.l - by) })
}

// The same hue, light enough to read as text and links on dark surfaces.
export function forDark(hex) {
  const c = hexToHsl(hex)
  return hslToHex({ ...c, s: Math.min(c.s, 85), l: Math.max(c.l, 66) })
}

// Colour wheel geometry: angle clockwise from the top = hue, distance from the centre =
// saturation. (dx, dy) is the pointer offset from the centre, dy pointing down; r is the radius.
export function wheelToHs(dx, dy, r) {
  const h = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360
  const s = Math.min(Math.hypot(dx, dy) / r, 1) * 100
  return { h, s }
}

export function hsToWheel(h, s, r) {
  const a = (h * Math.PI) / 180
  return { x: Math.sin(a) * (s / 100) * r, y: -Math.cos(a) * (s / 100) * r }
}
