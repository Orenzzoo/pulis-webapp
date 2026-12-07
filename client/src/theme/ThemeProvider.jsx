import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './context.js'
import { ACCENTS, BARS, DEFAULTS, FONT_SIZES } from './options.js'
import { darker, forDark } from './color.js'
import { APPEARANCE_KEY as KEY, loadPrefs } from './migrate.js'

const load = () => loadPrefs(localStorage)

// "Match device" follows the operating system's light/dark setting, live.
function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia?.(query).matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.(query)
    if (!mq) return
    const change = (e) => setOn(e.matches)
    mq.addEventListener('change', change)
    return () => mq.removeEventListener('change', change)
  }, [query])
  return on
}

// Applies the appearance choices as attributes on <html>; styles/themes.css does the rest.
export default function ThemeProvider({ children }) {
  const [prefs, setPrefs] = useState(load)
  const systemDark = useMedia('(prefers-color-scheme: dark)')
  const dark = prefs.mode === 'dark' || (prefs.mode === 'system' && systemDark)

  useEffect(() => {
    const el = document.documentElement
    el.dataset.theme = dark ? 'dark' : 'light'
    el.dataset.accent = prefs.accent
    el.dataset.density = prefs.density
    el.dataset.corners = prefs.corners
    el.toggleAttribute('data-glass', prefs.glass)
    el.dataset.glassStyle = prefs.glassStyle
    el.dataset.wallpaper = prefs.wallpaper

    // A colour-wheel accent is set inline (it beats the stylesheet's preset accents); dark mode
    // gets a lighter shade of the same hue so links stay readable.
    if (prefs.accent === 'custom') {
      const c = dark ? forDark(prefs.customAccent) : prefs.customAccent
      el.style.setProperty('--blue', c)
      el.style.setProperty('--blue-hover', dark ? forDark(darker(prefs.customAccent, -6)) : darker(c))
    } else {
      el.style.removeProperty('--blue')
      el.style.removeProperty('--blue-hover')
    }

    // Top bar and header band colour; "Same as accent" uses the light shade of the accent.
    const accentHex = prefs.accent === 'custom' ? prefs.customAccent : ACCENTS.find((a) => a.id === prefs.accent).swatch
    const bar =
      prefs.bar === 'custom' ? prefs.customBar : prefs.bar === 'accent' ? darker(accentHex, 6) : BARS.find((b) => b.id === prefs.bar).swatch
    if (prefs.bar === 'navy') el.style.removeProperty('--bar')
    else el.style.setProperty('--bar', bar)
    el.toggleAttribute('data-contrast', prefs.contrast)
    // Only the saved choice: Classic keeps upstream behavior. The workspace also follows the device
    // setting through its own @media rule (components/WorkspaceInteraction.css).
    el.toggleAttribute('data-reduce-motion', prefs.reduceMotion)
    el.style.fontSize = `${FONT_SIZES.find((f) => f.id === prefs.fontSize).px}px`
    el.style.colorScheme = dark ? 'dark' : 'light' // native inputs, scrollbars, date pickers
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs))
    } catch {
      // storage blocked: the choice still applies until reload
    }
  }, [prefs, dark])

  const value = useMemo(
    () => ({
      prefs,
      dark,
      set: (key, v) => setPrefs((p) => ({ ...p, [key]: v })),
      reset: () => setPrefs(DEFAULTS),
    }),
    [prefs, dark],
  )
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
