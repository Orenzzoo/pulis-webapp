import { useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'

// Draw a signature with a mouse, pen or finger. Calls onChange with a PNG data URL (transparent
// background) after each stroke, or null when cleared.
export default function SignaturePad({ onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const [empty, setEmpty] = useState(true)

  // Draw at the screen's pixel density so the signature isn't blurry on the PDF.
  useEffect(() => {
    const c = canvasRef.current
    const ratio = window.devicePixelRatio || 1
    c.width = c.offsetWidth * ratio
    c.height = c.offsetHeight * ratio
    const ctx = c.getContext('2d')
    ctx.scale(ratio, ratio)
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0b1d51'
  }, [])

  function point(e) {
    const r = canvasRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  function start(e) {
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    drawing.current = true
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(...point(e))
  }

  function move(e) {
    if (!drawing.current) return
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineTo(...point(e))
    ctx.stroke()
  }

  function end() {
    if (!drawing.current) return
    drawing.current = false
    setEmpty(false)
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  function clear() {
    const c = canvasRef.current
    c.getContext('2d').clearRect(0, 0, c.width, c.height)
    setEmpty(true)
    onChange(null)
  }

  return (
    <div className="sigpad">
      <canvas
        ref={canvasRef}
        className="sigpad__canvas"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
        aria-label="Signature pad: draw your signature"
        role="img"
      />
      {empty && <span className="sigpad__hint">Sign here</span>}
      <button type="button" className="btn btn--ghost btn--sm sigpad__clear" onClick={clear} disabled={empty}>
        <Eraser size={14} /> Clear
      </button>
    </div>
  )
}
