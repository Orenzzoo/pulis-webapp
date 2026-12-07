import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanPrefs, DEFAULTS } from '../src/theme/options.js'

test('saved appearance falls back to defaults for anything unknown or broken', () => {
  assert.deepEqual(cleanPrefs(null), DEFAULTS)
  assert.deepEqual(cleanPrefs('nonsense'), DEFAULTS)
  const p = cleanPrefs({ mode: 'dark', accent: 'teal', fontSize: 'huge', glass: 'yes', contrast: true })
  assert.equal(p.mode, 'dark')
  assert.equal(p.accent, 'teal')
  assert.equal(p.fontSize, 'default') // unknown size
  assert.equal(p.glass, false) // only a real true turns it on
  assert.equal(p.contrast, true)
})

test('custom colours and glass choices are checked when loaded', () => {
  const p = cleanPrefs({ accent: 'custom', customAccent: '#AB12CD', bar: 'custom', customBar: 'red', glassStyle: 'clear', wallpaper: 'mars' })
  assert.equal(p.accent, 'custom')
  assert.equal(p.customAccent, '#ab12cd')
  assert.equal(p.customBar, DEFAULTS.customBar) // not a hex colour
  assert.equal(p.glassStyle, 'clear')
  assert.equal(p.wallpaper, DEFAULTS.wallpaper)
  assert.equal(cleanPrefs({ fontSize: 'custom' }).fontSize, DEFAULTS.fontSize) // only colours take 'custom'
})
