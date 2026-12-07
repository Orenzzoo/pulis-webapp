import { cleanPrefs, MODES } from './options.js'

export const APPEARANCE_KEY = 'pulis.appearance'
// The workspace view used to keep its own plain 'system' | 'light' | 'dark' value here.
export const LEGACY_WORKSPACE_KEY = 'pulis.workspace.appearance'

// Pure: decides what the saved preferences are from the two raw stored strings.
// Precedence: an existing 'pulis.appearance' always wins. The legacy workspace value is used
// (as `mode` only) when 'pulis.appearance' is absent and the legacy value is valid; an
// invalid legacy value is ignored. `migrated` tells the caller to persist the result.
export function resolveStoredPrefs(currentRaw, legacyRaw) {
  if (currentRaw != null) {
    let parsed = null
    try {
      parsed = JSON.parse(currentRaw)
    } catch {
      // unreadable: cleanPrefs falls back to the defaults
    }
    return { prefs: cleanPrefs(parsed), migrated: false }
  }
  if (MODES.some((m) => m.id === legacyRaw)) {
    return { prefs: cleanPrefs({ mode: legacyRaw }), migrated: true }
  }
  return { prefs: cleanPrefs(null), migrated: false }
}

// Reads both keys from `storage`, applies the rule above, saves a migrated value right away
// (React StrictMode may call this twice) and always removes the legacy key.
export function loadPrefs(storage) {
  try {
    const { prefs, migrated } = resolveStoredPrefs(
      storage.getItem(APPEARANCE_KEY),
      storage.getItem(LEGACY_WORKSPACE_KEY),
    )
    if (migrated) storage.setItem(APPEARANCE_KEY, JSON.stringify(prefs))
    storage.removeItem(LEGACY_WORKSPACE_KEY)
    return prefs
  } catch {
    return cleanPrefs(null)
  }
}
