import { Moon, RotateCcw, Sparkles, Sun, SunMoon } from 'lucide-react'
import ColorChoice from './ColorChoice.jsx'
import { useTheme } from '../theme/useTheme.js'
import { ACCENTS, BARS, CORNERS, DENSITIES, FONT_SIZES, GLASS_STYLES, MODES, WALLPAPERS } from '../theme/options.js'
import '../styles/appearance.css'

const MODE_ICON = { light: Sun, dark: Moon, system: SunMoon }

// One row of choices shown as pill buttons.
function Choice({ label, options, value, onChange }) {
  return (
    <div className="appear__row">
      <span className="appear__label">{label}</span>
      <div className="segmented appear__choices" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} className={value === o.id ? 'is-active' : ''} onClick={() => onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Toggle({ label, hint, checked, onChange }) {
  return (
    <label className="appear__toggle">
      <span>
        <strong>{label}</strong>
        <small>{hint}</small>
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="appear__switch" aria-hidden="true" />
    </label>
  )
}

// Account settings → Appearance. Changes apply at once and are saved on this device.
export default function AppearanceSettings({ onClose, workspace = false }) {
  const { prefs, set, reset } = useTheme()

  return (
    <>
      <div className="appear">
        <section>
          <h3 className="appear__heading">Theme</h3>
          <div className="appear__modes" role="radiogroup" aria-label="Theme">
            {MODES.map((m) => {
              const Icon = MODE_ICON[m.id]
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.mode === m.id}
                  className={`appear__mode appear__mode--${m.id} ${prefs.mode === m.id ? 'is-on' : ''}`}
                  onClick={() => set('mode', m.id)}
                >
                  <span className="appear__thumb" aria-hidden="true"><i /><i /><i /></span>
                  <span className="appear__modename"><Icon size={15} /> {m.label}</span>
                </button>
              )
            })}
          </div>
        </section>

        {!workspace && (
          <>
            <section>
              <h3 className="appear__heading">Glass</h3>
              <Toggle
                label="Glass mode"
                hint="See-through panels over a wallpaper, like iOS"
                checked={prefs.glass}
                onChange={(v) => set('glass', v)}
              />
              {prefs.glass && (
                <>
                  <div className="appear__glasses" role="radiogroup" aria-label="Glass style">
                    {GLASS_STYLES.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        role="radio"
                        aria-checked={prefs.glassStyle === g.id}
                        className={`appear__glass appear__glass--${g.id} ${prefs.glassStyle === g.id ? 'is-on' : ''}`}
                        onClick={() => set('glassStyle', g.id)}
                      >
                        <span className="appear__pane" aria-hidden="true" />
                        <strong>{g.label}</strong>
                        <small>{g.sub}</small>
                      </button>
                    ))}
                  </div>
                  <Choice label="Wallpaper" options={WALLPAPERS} value={prefs.wallpaper} onChange={(v) => set('wallpaper', v)} />
                </>
              )}
            </section>

            <section>
              <h3 className="appear__heading">Colours</h3>
              <span className="appear__label">Accent: buttons, links, tabs and badges</span>
              <ColorChoice
                label="Accent colour"
                options={ACCENTS}
                value={prefs.accent}
                custom={prefs.customAccent}
                onPick={(v) => set('accent', v)}
                onCustom={(hex) => set('customAccent', hex)}
                checkContrast
              />
              <span className="appear__label">Top bar and header</span>
              <ColorChoice
                label="Top bar colour"
                options={BARS}
                value={prefs.bar}
                custom={prefs.customBar}
                fallbackSwatch={prefs.accent === 'custom' ? prefs.customAccent : ACCENTS.find((a) => a.id === prefs.accent).swatch}
                onPick={(v) => set('bar', v)}
                onCustom={(hex) => set('customBar', hex)}
                checkContrast
              />
            </section>

            <section>
              <h3 className="appear__heading">Text and layout</h3>
              <Choice label="Font size" options={FONT_SIZES} value={prefs.fontSize} onChange={(v) => set('fontSize', v)} />
              <p className="appear__sample" aria-hidden="true">The quick report reached the station at 9:30 AM.</p>
              <Choice label="Spacing" options={DENSITIES} value={prefs.density} onChange={(v) => set('density', v)} />
              <Choice label="Corners" options={CORNERS} value={prefs.corners} onChange={(v) => set('corners', v)} />
            </section>
          </>
        )}

        <section>
          <h3 className="appear__heading">Accessibility</h3>
          {!workspace && <Toggle
            label="Higher contrast"
            hint="Darker grey text and stronger borders"
            checked={prefs.contrast}
            onChange={(v) => set('contrast', v)}
          />}
          <Toggle
            label="Reduce motion"
            hint="Turn off animations and sliding effects"
            checked={prefs.reduceMotion}
            onChange={(v) => set('reduceMotion', v)}
          />
        </section>

        <p className="appear__note">
          <Sparkles size={14} /> {workspace
            ? 'Saved on this device. Accent, glass, wallpaper, text size and the other options apply to the original view only.'
            : 'Saved on this device. Other computers keep their own look.'}
        </p>
      </div>

      <footer className="modal__foot">
        {!workspace && (
          <button type="button" className="btn btn--ghost" onClick={reset}>
            <RotateCcw size={15} /> Reset to default
          </button>
        )}
        <span className="modal__spacer" />
        <button type="button" className="btn btn--primary" onClick={onClose}>Done</button>
      </footer>
    </>
  )
}
