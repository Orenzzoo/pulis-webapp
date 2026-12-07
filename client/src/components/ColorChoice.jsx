import { Check, Palette } from 'lucide-react'
import ColorWheel from './ColorWheel.jsx'

// Preset colour swatches plus a rainbow "Custom" swatch that opens the colour wheel.
// `options`: [{ id, label, swatch }] (swatch null = drawn by `fallbackSwatch`).
export default function ColorChoice({ label, options, value, custom, onPick, onCustom, fallbackSwatch, checkContrast }) {
  const isCustom = value === 'custom'
  return (
    <div className="colorchoice">
      <div className="appear__accents" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.id}
            aria-label={o.label}
            title={o.label}
            className={`appear__accent ${value === o.id ? 'is-on' : ''} ${o.swatch ? '' : 'appear__accent--match'}`}
            style={{ background: o.swatch ?? fallbackSwatch }}
            onClick={() => onPick(o.id)}
          >
            {value === o.id && <Check size={16} strokeWidth={3} />}
          </button>
        ))}
        <button
          type="button"
          role="radio"
          aria-checked={isCustom}
          aria-label="Custom colour"
          title="Custom colour"
          className={`appear__accent appear__accent--custom ${isCustom ? 'is-on' : ''}`}
          onClick={() => onPick('custom')}
        >
          {isCustom ? <span className="appear__customdot" style={{ background: custom }} /> : <Palette size={15} />}
        </button>
      </div>
      {isCustom && <ColorWheel value={custom} onChange={onCustom} checkContrast={checkContrast} />}
    </div>
  )
}
