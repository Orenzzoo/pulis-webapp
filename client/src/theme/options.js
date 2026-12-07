import { isHex } from './color.js'

// Appearance choices (Account settings → Appearance). Saved per device, not per account, so a
// shared station PC keeps one look and a personal phone keeps another.

export const DEFAULTS = {
  mode: 'system', // light | dark | system; new users follow the device
  glass: false,
  glassStyle: 'frosted',
  wallpaper: 'aurora',
  accent: 'blue',
  customAccent: '#1747a6',
  bar: 'navy',
  customBar: '#0b1d51',
  fontSize: 'default',
  density: 'comfortable',
  corners: 'rounded',
  contrast: false,
  reduceMotion: false,
}

export const MODES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match device' },
]

// `swatch` is only for the picker; the real colours live in styles/themes.css.
export const ACCENTS = [
  { id: 'blue', label: 'PNP blue', swatch: '#1747a6' },
  { id: 'navy', label: 'Navy', swatch: '#0b1d51' },
  { id: 'teal', label: 'Teal', swatch: '#0f766e' },
  { id: 'green', label: 'Green', swatch: '#15803d' },
  { id: 'purple', label: 'Purple', swatch: '#6d28d9' },
  { id: 'rose', label: 'Rose', swatch: '#be123c' },
  { id: 'orange', label: 'Orange', swatch: '#c2410c' },
]

// 'custom' uses the colour wheel (customAccent / customBar).
export const BARS = [
  { id: 'navy', label: 'PNP navy', swatch: '#0b1d51' },
  { id: 'black', label: 'Black', swatch: '#111318' },
  { id: 'slate', label: 'Slate', swatch: '#334155' },
  { id: 'accent', label: 'Same as accent', swatch: null },
]

export const GLASS_STYLES = [
  { id: 'frosted', label: 'Frosted', sub: 'Milky and soft' },
  { id: 'clear', label: 'Clear', sub: 'Thin, bright edges' },
  { id: 'tinted', label: 'Tinted', sub: 'Coloured by your accent' },
]

export const WALLPAPERS = [
  { id: 'aurora', label: 'Aurora' },
  { id: 'ocean', label: 'Ocean waves' },
  { id: 'station', label: 'Station photo' },
  { id: 'plain', label: 'Plain' },
]

// Root font size in px; most text is sized in rem, so the whole app scales with it.
export const FONT_SIZES = [
  { id: 'small', label: 'Small', px: 14 },
  { id: 'default', label: 'Default', px: 15 },
  { id: 'large', label: 'Large', px: 16.5 },
  { id: 'xlarge', label: 'Extra large', px: 18 },
]

export const DENSITIES = [
  { id: 'comfortable', label: 'Comfortable' },
  { id: 'compact', label: 'Compact' },
]

export const CORNERS = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'round', label: 'Extra round' },
]

// Stored prefs may be from an older version or edited by hand: keep only known values.
export function cleanPrefs(raw) {
  // accent and top bar also allow 'custom' (the colour wheel)
  const pick = (list, value, fallback) =>
    value === 'custom' || list.some((o) => o.id === value) ? value : fallback
  const hex = (value, fallback) => (isHex(value) ? value.toLowerCase() : fallback)
  const p = raw && typeof raw === 'object' ? raw : {}
  return {
    mode: MODES.some((m) => m.id === p.mode) ? p.mode : DEFAULTS.mode,
    glass: p.glass === true,
    glassStyle: GLASS_STYLES.some((g) => g.id === p.glassStyle) ? p.glassStyle : DEFAULTS.glassStyle,
    wallpaper: WALLPAPERS.some((w) => w.id === p.wallpaper) ? p.wallpaper : DEFAULTS.wallpaper,
    accent: pick(ACCENTS, p.accent, DEFAULTS.accent),
    customAccent: hex(p.customAccent, DEFAULTS.customAccent),
    bar: pick(BARS, p.bar, DEFAULTS.bar),
    customBar: hex(p.customBar, DEFAULTS.customBar),
    fontSize: FONT_SIZES.some((f) => f.id === p.fontSize) ? p.fontSize : DEFAULTS.fontSize,
    density: DENSITIES.some((d) => d.id === p.density) ? p.density : DEFAULTS.density,
    corners: CORNERS.some((c) => c.id === p.corners) ? p.corners : DEFAULTS.corners,
    contrast: p.contrast === true,
    reduceMotion: p.reduceMotion === true,
  }
}
