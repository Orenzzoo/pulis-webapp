import { useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { contrastWithWhite, hexToHsl, hslToHex, hsToWheel, isHex, wheelToHs } from '../theme/color.js'

const SIZE = 180 // px, the wheel's diameter

// A colour wheel: drag around the ring for the hue, toward the edge for stronger colour; the
// slider sets how light or dark it is; or type a hex code. Calls onChange with "#rrggbb".
// `checkContrast` warns when white text on the colour would be hard to read (buttons, badges).
export default function ColorWheel({ value, onChange, checkContrast = true }) {
  const wheelRef = useRef(null)
  const [hsl, setHsl] = useState(() => hexToHsl(value))
  const [text, setText] = useState(value)
  const r = SIZE / 2
  const dot = hsToWheel(hsl.h, hsl.s, r)

  function emit(next) {
    setHsl(next)
    const hex = hslToHex(next)
    setText(hex)
    onChange(hex)
  }

  function pickAt(e) {
    const box = wheelRef.current.getBoundingClientRect()
    const { h, s } = wheelToHs(e.clientX - box.left - r, e.clientY - box.top - r, r)
    emit({ ...hsl, h, s })
  }

  function down(e) {
    e.preventDefault()
    wheelRef.current.setPointerCapture(e.pointerId)
    pickAt(e)
  }

  // Arrow keys nudge the hue (left/right) and strength (up/down) for keyboard users.
  function key(e) {
    const step = e.shiftKey ? 10 : 2
    const moves = {
      ArrowLeft: { h: (hsl.h - step + 360) % 360 },
      ArrowRight: { h: (hsl.h + step) % 360 },
      ArrowUp: { s: Math.min(100, hsl.s + step) },
      ArrowDown: { s: Math.max(0, hsl.s - step) },
    }
    if (!moves[e.key]) return
    e.preventDefault()
    emit({ ...hsl, ...moves[e.key] })
  }

  function typed(e) {
    const v = e.target.value.trim()
    setText(v)
    const hex = v.startsWith('#') ? v : `#${v}`
    if (isHex(hex)) {
      setHsl(hexToHsl(hex))
      onChange(hex.toLowerCase())
    }
  }

  const hex = hslToHex(hsl)
  const lowContrast = checkContrast && contrastWithWhite(hex) < 4.5

  return (
    <div className="cwheel">
      <div
        ref={wheelRef}
        className="cwheel__wheel"
        style={{ width: SIZE, height: SIZE, '--light': `${hsl.l}%` }}
        onPointerDown={down}
        onPointerMove={(e) => e.buttons && pickAt(e)}
        onKeyDown={key}
        tabIndex={0}
        role="slider"
        aria-label="Colour wheel: arrow keys change the hue and strength"
        aria-valuetext={hex}
      >
        <span className="cwheel__dot" style={{ left: r + dot.x, top: r + dot.y, background: hex }} />
      </div>

      <div className="cwheel__side">
        <span className="cwheel__swatch" style={{ background: hex }} />
        <label className="cwheel__field">
          Brightness
          <input
            type="range"
            min="15"
            max="85"
            value={Math.round(hsl.l)}
            onChange={(e) => emit({ ...hsl, l: Number(e.target.value) })}
            style={{ '--from': hslToHex({ ...hsl, l: 15 }), '--mid': hslToHex({ ...hsl, l: 50 }), '--to': hslToHex({ ...hsl, l: 85 }) }}
          />
        </label>
        <label className="cwheel__field">
          Hex code
          <input value={text} onChange={typed} maxLength={7} spellCheck={false} />
        </label>
        {lowContrast && (
          <p className="cwheel__warn">
            <AlertTriangle size={14} /> White text on this colour is hard to read. Try it darker.
          </p>
        )}
      </div>
    </div>
  )
}
