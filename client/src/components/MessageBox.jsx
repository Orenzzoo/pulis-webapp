import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import './MessageBox.css'

// A hashtag joined with a colon (#BagongPNPparaSaBagongPilipinas:SerbisyongMabilis...) is longer
// than a line, and the box would break it at whatever letter hits the edge. Offer a break right
// after the colon instead. On screen only: Copy still sends `text` untouched.
function withHashtagBreaks(text) {
  const parts = text.split(/(?<=#\S*:)(?=\S)/)
  return parts.flatMap((part, i) => (i === 0 ? [part] : [<wbr key={i} />, part]))
}

// Report text styled like a chat bubble, with a button to copy it for Viber.
export default function MessageBox({ title, text }) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="msgbox">
      <header>
        <h3>{title}</h3>
        <button type="button" className={`btn btn--sm ${copied ? 'btn--ok' : 'btn--ghost'}`} onClick={copy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </header>
      <pre>{withHashtagBreaks(text)}</pre>
    </section>
  )
}
