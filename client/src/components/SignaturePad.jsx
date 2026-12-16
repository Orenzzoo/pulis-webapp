import { useEffect, useRef, useState } from 'react'
import { Eraser } from 'lucide-react'

// Draw a signature with a mouse, pen or finger. Calls onChange with a PNG data URL (transparent
// background) after each stroke, or null when cleared.
export default function SignaturePad({ onChange }) {
  const canvasRef = useRef(null)
  const drawing = useRef(false)
  const moved = useRef(false)
  const [empty, setEmpty] = useState(true)

  // Draw at the screen's pixel density so the signature isn't blurry on the PDF, and re-sync if
  // the modal resizes so pointer coordinates stay aligned with drawn strokes.
  useEffect(() => {
    const c = canvasRef.current
    const configure = (ctx, ratio) => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.lineWidth = 2.4
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = '#0b1d51'
    }
    const resize = () => {
      const ratio = window.devicePixelRatio || 1
      const nextW = Math.round(c.offsetWidth * ratio)
      const nextH = Math.round(c.offsetHeight * ratio)
      if (!nextW || !nextH || (c.width === nextW && c.height === nextH)) return
      let snapshot = null
      if (c.width > 0 && c.height > 0) {
        snapshot = document.createElement('canvas')
        snapshot.width = c.width
        snapshot.height = c.height
        snapshot.getContext('2d').drawImage(c, 0, 0)
      }
      c.width = nextW
      c.height = nextH
      const ctx = c.getContext('2d')
      if (snapshot) ctx.drawImage(snapshot, 0, 0, nextW, nextH)
      configure(ctx, ratio)
    }
    resize()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(resize)
    ro.observe(c)
    return () => ro.disconnect()
  }, [])

  function point(e) {
    const r = canvasRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  function start(e) {
    e.preventDefault()
    canvasRef.current.setPointerCapture(e.pointerId)
    drawing.current = true
    moved.current = false
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(...point(e))
  }

  function move(e) {
    if (!drawing.current) return
    moved.current = true
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineTo(...point(e))
    ctx.stroke()
  }

  function end() {
    if (!drawing.current) return
    drawing.current = false
    if (!moved.current) return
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
        onPointerCancel={end}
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
