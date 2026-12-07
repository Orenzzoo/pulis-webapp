import assert from 'node:assert/strict'
import { test } from 'node:test'
import { APPEARANCE_KEY, LEGACY_WORKSPACE_KEY, loadPrefs, resolveStoredPrefs } from '../src/theme/migrate.js'
import { cleanPrefs, DEFAULTS } from '../src/theme/options.js'

function fakeStorage(initial) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  }
}

test('new users follow the device', () => {
  assert.equal(DEFAULTS.mode, 'system')
  assert.equal(resolveStoredPrefs(null, null).prefs.mode, 'system')
  assert.equal(cleanPrefs({ mode: 'bogus' }).mode, 'system')
})

test('saved modes are kept', () => {
  assert.equal(resolveStoredPrefs(JSON.stringify({ mode: 'light' }), null).prefs.mode, 'light')
})

test('legacy workspace value becomes the mode when nothing else is saved', () => {
  const r = resolveStoredPrefs(null, 'dark')
  assert.equal(r.prefs.mode, 'dark')
  assert.equal(r.migrated, true)
  assert.deepEqual({ ...r.prefs, mode: 'system' }, DEFAULTS)
})

test('invalid legacy values are ignored', () => {
  const r = resolveStoredPrefs(null, 'purple')
  assert.equal(r.prefs.mode, 'system')
  assert.equal(r.migrated, false)
})

test('when both exist the upstream preference wins', () => {
  const r = resolveStoredPrefs(JSON.stringify({ mode: 'light', accent: 'teal' }), 'dark')
  assert.equal(r.prefs.mode, 'light')
  assert.equal(r.prefs.accent, 'teal')
  assert.equal(r.migrated, false)
})

test('loadPrefs saves the migrated value and removes the legacy key, even when read twice', () => {
  const s = fakeStorage({ [LEGACY_WORKSPACE_KEY]: 'dark' })
  assert.equal(loadPrefs(s).mode, 'dark')
  assert.equal(loadPrefs(s).mode, 'dark') // StrictMode runs initializers twice
  assert.equal(s.getItem(LEGACY_WORKSPACE_KEY), null)
  assert.equal(JSON.parse(s.getItem(APPEARANCE_KEY)).mode, 'dark')
})

test('loadPrefs drops the legacy key without touching existing preferences', () => {
  const s = fakeStorage({ [APPEARANCE_KEY]: JSON.stringify({ mode: 'light', glass: true }), [LEGACY_WORKSPACE_KEY]: 'dark' })
  const p = loadPrefs(s)
  assert.equal(p.mode, 'light')
  assert.equal(p.glass, true)
  assert.equal(s.getItem(LEGACY_WORKSPACE_KEY), null)
})
