// Logos for PDF letterheads, fetched from the bundled assets once and reused.
// pnp-seal.png: PNP seal from Wikimedia Commons (public domain, Philippine government work).
// sjdm-badge.png: the station badge, cropped from pulis-logo.png.
import pnpSeal from '../../../assets/pnp-seal.png'
import stationBadge from '../../../assets/sjdm-badge.png'

const SOURCES = { pnp: pnpSeal, station: stationBadge }
const cache = new Map()

function load(name) {
  if (!cache.has(name)) {
    const bytes = fetch(SOURCES[name]).then((r) => {
      if (!r.ok) throw new Error(`Logo ${name}: HTTP ${r.status}`)
      return r.arrayBuffer()
    })
    // Don't keep a failed fetch around, so the next PDF tries again.
    bytes.catch(() => cache.delete(name))
    cache.set(name, bytes)
  }
  return cache.get(name)
}

// Embeds each named logo once per PDF. A logo that fails to load is left out
// rather than stopping the whole document.
export async function embedLogos(pdf, names) {
  const logos = {}
  for (const name of new Set(names)) {
    try {
      logos[name] = await pdf.embedPng(await load(name))
    } catch (err) {
      console.warn(err)
    }
  }
  return logos
}
